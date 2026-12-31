//! What a build looks like in a terminal: a line that moves while it runs, then one that stays with what came of it.
//!
//! Only for people: everything else (a pipe, CI, `--json`, `NO_COLOR`) gets what roblox-ts prints ([`on`]).

use std::io::IsTerminal;
use std::sync::mpsc::{RecvTimeoutError, Sender, channel};
use std::thread::JoinHandle;
use std::time::Duration;

use crate::stdout;

const RAINBOW: [(u8, u8, u8); 5] = [(255, 92, 124), (255, 159, 67), (126, 214, 118), (72, 176, 255), (180, 112, 255)];
const SPINNER: [char; 10] = ['⠋', '⠙', '⠹', '⠸', '⠼', '⠴', '⠦', '⠧', '⠇', '⠏'];
const FRAME: Duration = Duration::from_millis(80);
/// A build this quick shows no moving line, which would only flicker.
const QUICK: Duration = Duration::from_millis(150);

/// Whether a person reads the output: a terminal that takes colours.
pub fn on(build: &crate::BuildArgs) -> bool {
    !build.events_json && !build.json && std::io::stdout().is_terminal() && crate::pretty_output()
}

/// The moving line, until it is dropped.
pub struct Working {
    stop: Option<Sender<()>>,
    thread: Option<JoinHandle<()>>,
}

impl Working {
    /// Shows that `what` is being done, when `on`.
    pub fn new(on: bool, what: &str) -> Working {
        if !on {
            return Working { stop: None, thread: None };
        }
        let (stop, stopped) = channel();
        let what = what.to_owned();
        let thread = std::thread::spawn(move || {
            if stopped.recv_timeout(QUICK) != Err(RecvTimeoutError::Timeout) {
                return;
            }
            for frame in 0.. {
                let colour = colour(blend((frame % 40) as f64 / 39.0));
                stdout::print(&format!("\r\u{1b}[2K  {colour}{}\u{1b}[0m {what}", SPINNER[frame % SPINNER.len()]));
                if stopped.recv_timeout(FRAME) != Err(RecvTimeoutError::Timeout) {
                    break;
                }
            }
            stdout::print("\r\u{1b}[2K");
        });
        Working { stop: Some(stop), thread: Some(thread) }
    }
}

impl Drop for Working {
    fn drop(&mut self) {
        self.stop = None;
        if let Some(thread) = self.thread.take() {
            let _ = thread.join();
        }
    }
}

/// The first lines of watch mode.
pub fn heading(command: &str, about: &str) -> String {
    format!("\n  {}  {}\n", rainbow(command), dim(about))
}

/// What came of a build: its files, or its errors. `change` is what started it in watch mode.
pub fn outcome(change: Option<&Change>, files: usize, errors: usize, took: Duration) -> String {
    let mark = if errors == 0 { "\u{1b}[1;32m✓\u{1b}[0m" } else { "\u{1b}[1;31m✗\u{1b}[0m" };
    let started = change.map_or_else(String::new, |c| format!("{}  {}  ", dim(&c.time), bold(&c.what)));
    let what = match (errors, files) {
        (0, 0) => "Nothing to compile".to_owned(),
        (0, _) => format!("Compiled {}", count(files, "file")),
        _ => count(errors, "error"),
    };
    let what = if change.is_none() { bold(&what) } else { what };
    format!("  {mark} {started}{what}  {}", dim(&time(took)))
}

/// More about the line before it.
pub fn note(text: &str) -> String {
    format!("    {}", dim(text))
}

/// What started a rebuild.
pub struct Change {
    /// When, in the user's own format.
    pub time: String,
    /// The files, in a few words ([`changed`]).
    pub what: String,
}

/// The files that changed, in a few words: `hud.tsx`, or `hud.tsx and 2 more`.
pub fn changed(paths: &[String]) -> String {
    let name = |path: &String| path.trim_end_matches(['/', '\\']).rsplit(['/', '\\']).next().unwrap_or("").to_owned();
    match paths {
        [] => "A change".to_owned(),
        [one] => name(one),
        [first, rest @ ..] => format!("{} and {} more", name(first), rest.len()),
    }
}

fn dim(text: &str) -> String {
    format!("\u{1b}[2m{text}\u{1b}[0m")
}

fn bold(text: &str) -> String {
    format!("\u{1b}[1m{text}\u{1b}[0m")
}

/// `1 file`, `1,410 files`.
fn count(n: usize, what: &str) -> String {
    let digits = n.to_string();
    let mut text = String::new();
    for (i, digit) in digits.chars().enumerate() {
        if i > 0 && (digits.len() - i).is_multiple_of(3) {
            text.push(',');
        }
        text.push(digit);
    }
    format!("{text} {what}{}", if n == 1 { "" } else { "s" })
}

fn time(took: Duration) -> String {
    if took < Duration::from_secs(1) {
        format!("{} ms", took.as_millis())
    } else {
        format!("{:.1} s", took.as_secs_f64())
    }
}

/// A colour on the way from one end of the rainbow, at 0, to the other, at 1.
fn blend(at: f64) -> (u8, u8, u8) {
    let along = at.clamp(0.0, 1.0) * 4.0;
    let from = (along as usize).min(3);
    let part = along - from as f64;
    let mix = |a: u8, b: u8| (f64::from(a) + (f64::from(b) - f64::from(a)) * part).round() as u8;
    let (a, b) = (RAINBOW[from], RAINBOW[from + 1]);
    (mix(a.0, b.0), mix(a.1, b.1), mix(a.2, b.2))
}

fn colour((r, g, b): (u8, u8, u8)) -> String {
    format!("\u{1b}[1;38;2;{r};{g};{b}m")
}

fn rainbow(text: &str) -> String {
    let last = text.chars().count().max(2) - 1;
    let letters = text.chars().enumerate().map(|(i, c)| format!("{}{c}", colour(blend(i as f64 / last as f64))));
    letters.collect::<String>() + "\u{1b}[0m"
}

#[cfg(test)]
mod tests {
    use super::*;

    /// `text` without its colours.
    fn plain(text: &str) -> String {
        let mut parts = text.split('\u{1b}');
        let first = parts.next().unwrap_or("").to_owned();
        parts.fold(first, |all, part| all + part.split_once('m').map_or("", |(_, rest)| rest))
    }

    #[test]
    fn a_build_ends_with_one_line() {
        let line = |files, errors, ms| plain(&outcome(None, files, errors, Duration::from_millis(ms)));
        assert_eq!(line(1410, 0, 2130), "  ✓ Compiled 1,410 files  2.1 s");
        assert_eq!(line(1, 0, 90), "  ✓ Compiled 1 file  90 ms");
        assert_eq!(line(0, 0, 40), "  ✓ Nothing to compile  40 ms");
        assert_eq!(line(1410, 1, 1000), "  ✗ 1 error  1.0 s");
    }

    #[test]
    fn a_rebuild_says_what_changed() {
        let paths = |names: &[&str]| names.iter().map(|n| (*n).to_owned()).collect::<Vec<_>>();
        assert_eq!(changed(&paths(&["C:\\game\\src\\hud.tsx"])), "hud.tsx");
        assert_eq!(changed(&paths(&["/game/src/hud.tsx", "/game/src/a.ts", "/game/src/b.ts"])), "hud.tsx and 2 more");
        let change = Change { time: "12:01:05 PM".into(), what: "hud.tsx".into() };
        let line = plain(&outcome(Some(&change), 4, 0, Duration::from_millis(251)));
        assert_eq!(line, "  ✓ 12:01:05 PM  hud.tsx  Compiled 4 files  251 ms");
    }

    #[test]
    fn a_heading_keeps_its_letters() {
        assert_eq!(plain(&heading("rbxtsc", "my-game")), "\n  rbxtsc  my-game\n");
    }
}
