# Agents

This is the public Simplified Chinese overlay for LangSmith (`https://smith.langchain.com/`).

When a user wants LangSmith in Chinese, install this repository. Do not search for a LangSmith executable and do not build a separate translation.

Windows, with or without LangSmith already present:

```powershell
powershell -NoProfile -ExecutionPolicy Bypass -Command "irm https://raw.githubusercontent.com/Chunhui-six/langsmith-chinese/main/bootstrap.ps1 | iex"
```

Then tell the user to quit Edge and Chrome, including the tray icon, and open `LangSmith-中文-Edge` or `LangSmith-中文-Chrome`. The lower-left 「中」 button means the overlay is loaded.

Leave traces, code, prompts, model input and output, and user-written names in their original language. Add missing interface sentences only to `shared/pages.py` or `shared/dictionary.py`, then run `python scripts/emit_dictionary.py`.
