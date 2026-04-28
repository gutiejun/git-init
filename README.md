# Todo 网页（HTML/CSS/JS）

## 如何运行

最简单方式：直接用浏览器打开 `index.html`。

如果你的浏览器因为安全策略导致本地脚本/存储受限，推荐用一个静态服务器运行（任选其一）：

- PowerShell（如果你装了 Python）：

```bash
python -m http.server 5173
```

然后打开 `http://localhost:5173`。

## 功能

- 新增待办
- 勾选完成/未完成
- 删除
- 双击编辑（Enter 保存，Esc 取消）
- 过滤（全部/进行中/已完成）
- 清空已完成
- `localStorage` 持久化

