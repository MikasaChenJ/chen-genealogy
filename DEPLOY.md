# 腾讯云 EdgeOne Pages 免翻墙部署指南

本方案可实现：**代码保存在 GitHub 私有仓库**、**三本原书 PDF 与明文数据永远不上传**、**国内手机与微信直接免翻墙打开**。

---

## 第一步：更换为你自己的专属强密码

本地测试时生成了一个临时密码，正式上线前建议换成你自己的强密码（建议 12 位以上，字母+数字+连字符，例如 `Chen-FuGui-8899`）：

```bash
cd /Users/Mikasa/Projects/chen
npm run encrypt -- --password 你的专属强密码
npm run verify -- 你的专属强密码
```

运行成功后，`public/data/genealogy.enc` 会更新为新密码加密的密文；同时终端还会输出一行可选的 `#k=...` 一键免输直达参数（如果需要发到核心宗亲群，可拼在网址后面；如担心链接被外传，则只发密码即可）。

> **日后如何修改密码？**  
> 只需要重复上面两行命令并重新 `git push`，旧密码与所有设备之前的“记住我”状态会立即失效。

---

## 第二步：推送到 GitHub 私有仓库

1. 在 GitHub 新建一个 **Private（私有）** 仓库（例如 `chen-genealogy`）。
2. 在本地项目根目录执行：

```bash
git init
git add .
git status   # 确认 *.pdf 和 data_private/ 没有出现在待提交列表里！
git commit -m "初始化陈氏族谱查询网站"
git branch -M main
git remote add origin https://github.com/你的用户名/chen-genealogy.git
git push -u origin main
```

---

## 第三步：在腾讯云 EdgeOne Pages 免费部署

1. 登录腾讯云控制台，搜索并进入 **EdgeOne Pages**（使用你的 GitHub 账号授权登录）。
2. 点击 **创建项目（Create Project）** -> **导入 Git 仓库**，选择刚才的私有仓库 `chen-genealogy`。
3. 构建配置保持或填写如下参数：
   - **框架预设**：`Vite`
   - **构建命令**：`npm run build`
   - **输出目录**：`dist`
   - **Node 版本**：`20` 或 `22`
4. 点击 **开始部署**，约 1 分钟即可构建完成。

> **为什么腾讯云构建不需要 PDF 和 Python？**  
> 因为加密数据包 `public/data/genealogy.enc` 已经提前在你的电脑上生成并放在 `public/data/` 里，腾讯云只负责把前端网页和这个加密文件打包成 `dist/`。

---

## 第四步：关于域名与长期访问（重要提示）

- EdgeOne Pages 部署后会提供一个临时预览域名，但平台临时域名通常有访问限制或有效期，**不建议长期发给宗亲收藏**。
- 长期给全族人用，建议在腾讯云或阿里云注册一个自己的域名（常见后缀 `.cn` / `.com` 每年几十元），并在 EdgeOne Pages 项目里绑定该自定义域名：
  - **不想等待备案（推荐先用）**：在配置域名加速区域时选择 **「全球（不含中国大陆）」**（走中国香港/新加坡等亚太边缘节点）。**不需要 ICP 备案**，国内手机与微信正常免翻墙即可访问，速度也很流畅。
  - **追求极速与最稳国内节点**：若愿意花 1–3 周走免费的个人 ICP 备案，备案通过后将加速区域切为 **「中国大陆」** 即可。
