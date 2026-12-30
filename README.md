# 2027 · 丁未羊年元旦长卷与 3D 粒子祝福羊

现代新中式元旦跨年网页：六章岁末长卷（启封 → 2026 丙午记事 → 岁末翻历与九事 → 丁未拾笺 → 跨年灯下 → 终章 3D 粒子文字祝福羊 + 中式拖尾烟花），搭载轻量 Node.js + SQLite 多人互动祝福墙。

---

## 1. 本地联调

```bash
# 1) 安装依赖
npm install

# 2) 配置本地管理口令（可选，用于测试删帖/置顶）
cp .env.example .env

# 3) 启动后端 API（默认 http://127.0.0.1:3001，数据落盘到 ./data/blessings.sqlite）
npm run server

# 4) 新开终端启动前端开发服务（http://localhost:5173，自动代理 /api 到 3001）
npm run dev
```

---

## 2. 服务器 Docker 一键部署（推荐）

将整个项目目录上传或 `git clone` 到 Linux 服务器后：

```bash
# 1) 生成环境变量文件，并修改 ADMIN_PASSPHRASE 为你的高强度管理口令
cp .env.example .env
vim .env

# 2) 确保数据目录可被容器内非 root 用户 (uid 1000) 写入
mkdir -p data && chown -R 1000:1000 data

# 3) 构建并后台启动单容器（内存上限 256M，实际常驻约 60–80MB）
docker compose up -d --build

# 4) 检查健康状态
curl http://127.0.0.1:3001/api/health
```

### Nginx + HTTPS 反向代理

1. 复制 [deploy/nginx.conf.example](deploy/nginx.conf.example) 到 `/etc/nginx/conf.d/hny2027.conf`，将 `2027.example.com` 替换为你的域名；
2. 若尚未申请证书，可先保留 80 端口块后执行 `certbot --nginx -d 2027.example.com`；
3. 验证并重载 Nginx：
   ```bash
   nginx -t && systemctl reload nginx
   ```

> `docker-compose.yml` 默认仅绑定 `127.0.0.1:3001`，并配合 `TRUST_PROXY=1` 与 Nginx 的 `X-Forwarded-For` 读取真实访客 IP 做频控。

---

## 3. 分享玩法与隐藏管理入口

- **通用群发链接**：`https://你的域名/`（默认落款 `punctum.`）
- **定制专属贺卡**：`https://你的域名/?to=阿泽` 或 `https://你的域名/?to=阿泽&from=punctum.`（也可在终章底部点击「定制链接」一键生成）
- **隐藏管理入口（删帖 / 置顶）**：
  - 方式 A：直接访问 `https://你的域名/?admin=1`（地址栏会自动隐去参数并弹出管理口令框）；
  - 方式 B：打开「祝福墙」后，**连续点击标题「2027 祝福墙」5 次**呼出管理口令框。
  - 验证通过后，祝福墙每条留言右下角会出现「置顶 / 取消置顶」和「删除」按钮（口令仅存于当前标签页 `sessionStorage`）。

---

## 4. 数据备份

所有祝福实时原子落盘在宿主机 `./data/blessings.sqlite`，随时可直接拷贝备份：

```bash
cp data/blessings.sqlite data/blessings.backup.$(date +%Y%m%d-%H%M).sqlite
```
