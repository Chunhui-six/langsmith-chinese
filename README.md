# LangSmith 简体中文

一键把 [LangSmith](https://smith.langchain.com/) 的菜单、页面、弹窗和按钮提示切换成简体中文。适用于 Windows 上的 Microsoft Edge 和 Google Chrome。

Unofficial Simplified Chinese interface for LangSmith. One double-click on Windows. It does not upload traces, prompts, or account data.

非官方项目，与 LangChain 无关。

## 其他人怎么一键安装

1. 下载本仓库的 Source code ZIP，并解压到一个普通文件夹。不要在压缩包里直接运行。
2. 双击 `一键汉化.bat`。
3. 完全退出 Edge 和 Chrome，包括任务栏托盘里的图标。
4. 打开桌面上新出现的 `LangSmith-中文-Edge` 或 `LangSmith-中文-Chrome`。

脚本不需要 Python，也不需要管理员权限。它只做这几件事：

- 把扩展复制到当前用户的 `%LOCALAPPDATA%\LangSmithZh\extension`
- 给本机已安装的 Edge、Chrome 各生成一个桌面快捷方式
- 如果桌面上已经有 LangSmith 图标，先备份为 `LangSmith.english.lnk`，再让原图标也加载汉化

左下角的圆形「中」按钮可以切回英文。扩展弹窗里也能切换。

恢复：双击 `恢复英文.bat`，完全退出浏览器后再打开 LangSmith。

已经装过旧版本时，再双击一次 `一键汉化.bat` 就会换成新词典。

## 翻译范围

会替换对得上的整段界面文案，例如导航、设置、追踪页、数据集、评估、提示词、部署，以及「3 hours ago」「$39/seat/mo」这类完整界面句子。已经是中文、括号里还留着英文的标签，会去掉括号中的英文。

不翻译追踪内容、数据集样本、提示词正文、代码、模型输入输出，以及你自己写的名字。这些内容一改就会影响调试。

LangSmith 新加、词典里还没有的整句会暂时保持英文。扩展弹窗可以复制定位到的短按钮文案，再补进 `shared/dictionary.py`。文案只存在这台电脑上。

## 参与补充

```powershell
python scripts/emit_dictionary.py
node --test tests/engine.test.mjs
```

只添加整段界面原文，不要加入账号、邮箱、密钥或别人的名字。

## 许可

[MIT](LICENSE)。LangSmith 的名称和产品界面归其权利人所有。本仓库不包含 LangSmith 程序。
