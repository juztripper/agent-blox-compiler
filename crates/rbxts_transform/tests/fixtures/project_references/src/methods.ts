import plain, {
	adder,
	byName,
	constant,
	Holder,
	later,
	list,
	makeAdder,
	makers,
	maybe,
	readonlyList,
	Tools,
} from "../projects/shared/src/methods";

print(adder.add(1), adder.arrow(1), adder.method(1), adder.free(1), adder.nested.first(1, 2), makeAdder(3).add(1));
print(new Holder().adder.add(1), new Holder().plain(1));
print(list[0].add(1), constant.frozen(1), readonlyList[0].add(1), byName.get("add")!.add(1), maybe?.add(1), plain.add(1));
print(makers.make().add(1), makers.several()[1].add(1), Tools.inner.add(1).more(2));
later().then((o) => print(o.add(1)));
