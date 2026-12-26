import argparse
import os


def main() -> None:
    p = argparse.ArgumentParser(description="SyntaPrompt entropy compression service")
    p.add_argument("--host", default="127.0.0.1", help="bind address (default: localhost only)")
    p.add_argument("--port", type=int, default=8765)
    p.add_argument("--scorer", choices=["causal", "frequency"], default=os.environ.get("SYNTAPROMPT_SCORER", "causal"))
    p.add_argument("--model", default=os.environ.get("SYNTAPROMPT_MODEL", "Qwen/Qwen2.5-0.5B"))
    a = p.parse_args()
    os.environ["SYNTAPROMPT_SCORER"] = a.scorer
    os.environ["SYNTAPROMPT_MODEL"] = a.model

    import uvicorn

    from .app import create_app

    uvicorn.run(create_app(), host=a.host, port=a.port)


if __name__ == "__main__":
    main()
