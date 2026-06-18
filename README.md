# 课题组报销记账

一个可部署到 HTTPS 静态托管的 PWA 记账工具，用来记录 1500 元提前报销额度、每笔花费和对应 PDF 发票。

## 本地预览

```bash
python3 -m http.server 4173
```

电脑打开 `http://localhost:4173`。手机临时访问时，需要手机和电脑在同一个局域网，并使用电脑的局域网 IP。

## 手机长期使用

把整个目录部署到 GitHub Pages、Netlify 或 Vercel 这类 HTTPS 静态网站服务。手机第一次打开部署后的网址后：

1. iPhone Safari：分享按钮 -> 添加到主屏幕。
2. Android Chrome：菜单 -> 安装应用或添加到主屏幕。

之后可从主屏幕打开。页面、样式和脚本会离线缓存，花费记录和 PDF 发票保存在手机浏览器本地。

注意：本工具不会自动把手机本地数据同步到电脑或云端。

## GitHub Pages 部署

1. 在 GitHub 新建一个仓库，例如 `reimbursement-ledger`，建议设为 Public。
2. 在本目录提交代码并推送到 GitHub。
3. 打开仓库页面，进入 Settings -> Pages。
4. 在 Build and deployment 中选择 Deploy from a branch。
5. Branch 选择 `main`，Folder 选择 `/(root)`，点击 Save。
6. 等 GitHub Actions 跑完后，Pages 页面会显示网站地址。

部署后，用 iPhone Safari 打开这个 HTTPS 地址，再通过分享按钮添加到主屏幕。
