//! This project's rbxtsc: agent-blox-compiler's command line with the project's plugins.

#[global_allocator]
static GLOBAL: mimalloc_safe::MiMalloc = mimalloc_safe::MiMalloc;

fn main() -> std::process::ExitCode {
    rbxts_cli::Cli::new()
        // .plugin(my_plugin::MyPlugin)
        .run()
}
