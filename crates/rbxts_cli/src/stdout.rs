//! Printing to stdout. `println!` panics when nothing reads the output any more (`rbxtsc | head`), which looks like a
//! crash of the compiler, and the build it reports went fine.

use std::io::{ErrorKind, Write};
use std::sync::atomic::{AtomicBool, Ordering};

/// Nothing takes the output any more.
static CLOSED: AtomicBool = AtomicBool::new(false);

/// Prints `text` as it is. Once stdout is closed this prints nothing; any other failure is reported once.
pub fn print(text: &str) {
    if closed() {
        return;
    }
    let mut out = std::io::stdout().lock();
    if let Err(e) = out.write_all(text.as_bytes()).and_then(|()| out.flush()) {
        CLOSED.store(true, Ordering::Relaxed);
        if e.kind() != ErrorKind::BrokenPipe {
            eprintln!("rbxtsc: could not write to stdout: {e}");
        }
    }
}

/// [`print()`], with a line end.
pub fn line(text: &str) {
    print(&format!("{text}\n"));
}

/// Whether a print failed.
pub fn closed() -> bool {
    CLOSED.load(Ordering::Relaxed)
}
