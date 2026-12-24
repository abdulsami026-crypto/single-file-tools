# Single-File Tools · 中文说明

**14 个小工具，每个只有 1 个 HTML 文件。** 不用安装、不用构建、不追踪、不发起任何网络请求——保存到本地即可永久离线使用。

[English README](README.md) · [**▶ 在线体验**](https://gyy147852qq-boop.github.io/single-file-tools/)

## 为什么是「单文件」

- **一个文件就是一个工具**：CSS、JS 全部内联，零依赖。把 `tools/json-formatter.html` 拷进 U 盘照样能用。
- **断网可用**：打开开发者工具 → Network 刷新页面，0 个请求。
- **小到可以通读**：平均约 9 KB，信任之前可以自己读完每一行。
- **永久属于你**：在线工具会下线、会收费，存在硬盘里的文件不会。

## 工具列表

| 工具 | 作用 | 分类 |
|------|------|------|
| [JSON Formatter](tools/json-formatter.html) | 格式化、校验、键排序、压缩 JSON，报错带行列号 | 文本与数据 |
| [Text Tools](tools/text-tools.html) | 统计字符/单词/行数/阅读时间，各种命名风格互转 | 文本与数据 |
| [Diff Checker](tools/diff-checker.html) | 逐行文本对比，高亮新增与删除 | 文本与数据 |
| [Regex Tester](tools/regex-tester.html) | 实时测试 JS 正则，高亮匹配与捕获组 | 文本与数据 |
| [Number Base Converter](tools/number-base.html) | 二/八/十/十六及 2–36 进制互转，BigInt 大数精度 | 文本与数据 |
| [Base64 Encoder](tools/base64.html) | Base64 编解码，支持 UTF-8 与 URL-safe | 编码 |
| [URL Encoder](tools/url-encoder.html) | 查询参数与完整 URL 的百分号编解码 | 编码 |
| [Image to Base64](tools/image-to-base64.html) | 图片转 Base64 Data URI，可直接贴进 CSS/HTML | 编码 |
| [Hash Generator](tools/hash-generator.html) | SHA-1 / 256 / 384 / 512 摘要（Web Crypto） | 安全 |
| [JWT Decoder](tools/jwt-decoder.html) | 解析 JWT 的 header、payload 与 exp/iat/nbf | 安全 |
| [Password Generator](tools/password-generator.html) | 加密随机密码，带熵值与强度条 | 安全 |
| [UUID Generator](tools/uuid-generator.html) | 批量生成 UUID v4，格式可选 | 安全 |
| [Timestamp Converter](tools/timestamp-converter.html) | Unix 秒/毫秒与 ISO、本地时间、相对时间互转 | 时间 |
| [Color Converter](tools/color-converter.html) | HEX/RGB/HSL/HSV 互转、色阶、WCAG 对比度 | 设计 |

## 快速开始

1. 打开[在线体验](https://gyy147852qq-boop.github.io/single-file-tools/)直接用。
2. 想单独保存一个工具：右键工具链接 →「链接另存为」，双击打开即可离线使用。
3. 全部拿走：

```bash
git clone https://github.com/gyy147852qq-boop/single-file-tools.git
```

## 隐私

零统计、零 Cookie、零账号、零外链资源；`fetch` / `XMLHttpRequest` / `WebSocket` 等网络 API 由 `scripts/check.mjs` 在每次 PR 时强制检查禁止。`localStorage` 只用来记住明暗主题。

## 贡献

新增工具必须满足：`tools/` 下单个自包含 HTML、内联样式与脚本、无任何外部资源与网络请求、小于 100 KB、支持深色模式，并在 `index.html` 的 `TOOLS` 清单中登记。然后运行：

```bash
node scripts/check.mjs
node scripts/test.mjs
```

详见 [CONTRIBUTING.md](CONTRIBUTING.md)（英文）。

## 许可证

[MIT](LICENSE)。如果这些小工具帮你省了一次点击，给个 ⭐ 能让更多人看到它。