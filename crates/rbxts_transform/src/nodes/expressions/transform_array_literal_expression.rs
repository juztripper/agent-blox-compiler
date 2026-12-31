//! `nodes/expressions/transformArrayLiteralExpression.ts`

use rbxts_luau::{AssignmentOperator, BinaryOperator, Expr, UnaryOperator, create, globals};
use tsrs_ast::{Kind, Node};
use tsrs_core::P;

use crate::classes::prereqs::Prereqs;
use crate::classes::transform_state::TransformState;
use crate::nodes::expressions::transform_expression::transform_expression;
use crate::util::create_spread_loop::{create_spread_loop, move_values};
use crate::util::ensure_transform_order::ensure_transform_order;
use crate::util::types::{is_array_type, is_definitely_type, is_possibly_undefined};
use crate::util::value_to_id_str::value_to_id_str;

/// How many values an array under construction holds: those that `counted` (a local) counts, and `more`.
struct Length {
    counted: Option<Expr>,
    more: u32,
}

impl Length {
    /// `length + n`
    fn plus(&self, n: u32) -> Expr {
        match &self.counted {
            None => create::number(f64::from(self.more + n)),
            Some(id) => create::binary(id.clone(), BinaryOperator::Add, create::number(f64::from(self.more + n))),
        }
    }

    /// The local that counts everything, for a loop that adds to it.
    fn in_local(&mut self, prereqs: &mut Prereqs) -> Expr {
        let more = create::number(f64::from(std::mem::take(&mut self.more)));
        match &self.counted {
            None => self.counted = Some(prereqs.push_to_var(more, "length")),
            Some(id) if more != create::number(0.0) => {
                prereqs.push(create::assignment(id.clone(), AssignmentOperator::Add, more));
            }
            Some(_) => {}
        }
        self.counted.clone().expect("set above")
    }
}

/// An array literal with a spread in it.
struct ArrayBuilder {
    /// The elements so far, as long as they can stand in a table constructor.
    inline: Vec<Expr>,
    /// The table constructor is as long as it looks: no element can be `nil`, or be a call that returns more values.
    is_exact: bool,
    /// From then on, the temporary with the array.
    array: Option<(Expr, Length)>,
}

impl ArrayBuilder {
    /// The temporary, made of the elements so far if there is none yet.
    fn array(&mut self, prereqs: &mut Prereqs) -> &mut (Expr, Length) {
        self.array.get_or_insert_with(|| {
            let count = self.inline.len() as u32;
            let is_exact = self.is_exact && !self.inline.last().is_some_and(Expr::is_call);
            let array = prereqs.push_to_var(create::array(std::mem::take(&mut self.inline)), "array");
            let length = if is_exact { Length { counted: None, more: count } } else { measured(prereqs, &array) };
            (array, length)
        })
    }
}

/// The length of `array`, in a local.
fn measured(prereqs: &mut Prereqs, array: &Expr) -> Length {
    let length = create::unary(UnaryOperator::Len, array.clone());
    Length { counted: Some(prereqs.push_to_var(length, "length")), more: 0 }
}

/// `transformArrayLiteralExpression`: an inline array, or, from the first spread (or a later element with
/// prerequisites) on, a temporary filled with `table.move`, loops and indexed assignments.
///
/// rbxts-rs: an array that starts with the values of another is made by moving them, at its full size when the elements
/// after them are written one by one. `table.clone` takes 20 to 40 % less time for it, but it would copy the list's
/// metatable, its other fields, and the space of a list that was cleared.
pub fn transform_array_literal_expression(
    state: &mut TransformState<'_>,
    prereqs: &mut Prereqs,
    node: P<Node>,
) -> Expr {
    build_array(state, prereqs, node.elements())
}

/// The array of `elements`, which can be spreads.
pub fn build_array(state: &mut TransformState<'_>, prereqs: &mut Prereqs, elements: &[P<Node>]) -> Expr {
    let is_spread = |element: &P<Node>| element.kind() == Kind::SpreadElement;
    if !elements.iter().any(is_spread) {
        return create::array(ensure_transform_order(state, prereqs, elements));
    }

    let mut builder = ArrayBuilder { inline: Vec::new(), is_exact: true, array: None };
    for (i, &element) in elements.iter().enumerate() {
        let is_last = i == elements.len() - 1;
        if !is_spread(&element) {
            let mut expression_prereqs = Prereqs::new();
            let expression = transform_expression(state, &mut expression_prereqs, element);
            if !expression_prereqs.statements.is_empty() && !builder.inline.is_empty() {
                builder.array(prereqs);
            }
            prereqs.push_list(expression_prereqs.statements);
            if let Some((array, length)) = &mut builder.array {
                prereqs.push(create::assignment(
                    create::computed_index(array.clone(), length.plus(1)),
                    AssignmentOperator::Assign,
                    expression,
                ));
                length.more += 1;
            } else {
                let t = state.get_type(element);
                builder.is_exact &= !is_possibly_undefined(state, t);
                builder.inline.push(expression);
            }
            continue;
        }

        let source = element.expression().expect("a spread element has an expression");
        let t = state.get_type(source);
        let is_array = is_definitely_type(state, t, &[&is_array_type]);
        if !builder.inline.is_empty() {
            builder.array(prereqs);
        }
        let expression = transform_expression(state, prereqs, source);
        if !is_array {
            let (array, length) = builder.array(prereqs);
            let length = length.in_local(prereqs);
            let spread_loop = create_spread_loop(state, prereqs, source, expression, array, &length);
            prereqs.push_list(spread_loop);
            continue;
        }

        if builder.array.is_none() && matches!(expression, Expr::Array(_)) {
            // `{ pair() }` of a LuaTuple, or an array written there: nothing else has it
            if is_last {
                return expression;
            }
            let array = prereqs.push_to_var(expression, "array");
            let length = measured(prereqs, &array);
            builder.array = Some((array, length));
            continue;
        }
        let list = if expression.is_any_identifier() {
            expression
        } else {
            let name = value_to_id_str(&expression);
            prereqs.push_to_var(expression, if name.is_empty() { "list" } else { &name })
        };
        let list_length = create::unary(UnaryOperator::Len, list.clone());
        match &mut builder.array {
            None if is_last => return move_values(list, list_length, create::number(1.0), create::array(Vec::new())),
            None => {
                let length = measured(prereqs, &list);
                let written = elements[i + 1..].iter().take_while(|e| !is_spread(e)).count() as u32;
                let target = if written == 0 {
                    create::array(Vec::new())
                } else {
                    create::call(globals::table::create(), vec![length.plus(written)])
                };
                let list_length = length.counted.clone().expect("a local");
                let values = move_values(list, list_length, create::number(1.0), target);
                builder.array = Some((prereqs.push_to_var(values, "array"), length));
            }
            Some((array, length)) => {
                let name = if length.counted.is_none() { "length" } else { "listLength" };
                let list_length = if is_last { list_length } else { prereqs.push_to_var(list_length, name) };
                let values = move_values(list, list_length.clone(), length.plus(1), array.clone());
                prereqs.push(create::call_statement(values));
                if !is_last {
                    match &length.counted {
                        None => length.counted = Some(list_length),
                        Some(id) => {
                            prereqs.push(create::assignment(id.clone(), AssignmentOperator::Add, list_length));
                        }
                    }
                }
            }
        }
    }

    match builder.array {
        Some((array, _)) => array,
        None => create::array(builder.inline),
    }
}
