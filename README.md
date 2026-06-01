# 飞书多维表格 MySQL 数据同步连接器

将 MySQL 数据库中的表数据同步到飞书多维表格的连接器插件。支持用户配置数据库连接、选择同步表、自动映射字段类型并手动调整，实现数据手动或自动同步。

## 功能特性

- MySQL 数据库连接管理（保存、测试、复用连接配置）
- 数据库和表的选择浏览
- MySQL 字段类型到飞书多维表格字段类型的自动映射
- 字段映射的手动调整（修改飞书字段名、类型、主键、跳过字段）
- 分页数据同步（每批次最多 1000 条）
- 请求签名验证（SHA-1）

## 环境要求

- Node.js >= 18
- npm >= 9
- 可访问的 MySQL 5.7+ / 8.0+ 实例
- 公网可访问的部署地址 + HTTPS 证书（飞书 Base 服务需要调用插件接口）

## 项目结构

```
feishu-data-connector/
├── server/                  # 后端 Express 服务
│   ├── index.js             # 服务入口（HTTP + HTTPS 双协议）
│   ├── config.js            # 环境配置
│   ├── request-sign.js      # 请求签名验证
│   ├── services/
│   │   ├── mysql.js         # MySQL 连接与查询
│   │   ├── sqlite.js        # SQLite 连接配置存储
│   │   └── field-mapping.js # 字段类型映射
│   └── routes/
│       ├── meta.js          # meta.json 路由
│       ├── table-meta.js    # 表结构接口
│       ├── records.js       # 记录接口
│       └── connections.js   # 连接管理 API
├── client/                  # 前端 React 应用
│   ├── src/
│   │   ├── App.tsx          # 主应用（步骤向导）
│   │   ├── steps/           # 4个配置步骤组件
│   │   └── services/api.ts  # API 调用封装
│   └── ...
├── public/
│   └── meta.json            # 飞书连接器元数据
└── package.json
```

## 快速开始（本地开发）

```bash
# 1. 克隆项目
git clone https://github.com/Yizhixiaomiao/feishu_data_connector.git
cd feishu-data-connector

# 2. 安装后端依赖
npm install

# 3. 安装前端依赖
cd client && npm install && cd ..

# 4. 启动后端服务（默认端口 3000）
node server/index.js

# 5. 启动前端开发服务器（默认端口 5173，新终端）
cd client && npm run dev
```

前端开发服务器已配置代理，`/api` 请求会自动转发到后端 `localhost:3000`。

---

## 生产环境部署指南

本指南基于实际部署经验编写，记录了常见问题和解决方案。

### 关键注意事项

> **⚠️ HTTPS 是必须的**
> 飞书桌面客户端运行在 HTTPS 环境中，通过 iframe 加载前端页面。**如果前端地址是 HTTP，会被浏览器 Mixed Content 策略拦截**，表现为配置页面空白或无法获取服务信息。
>
> **⚠️ 必须使用受信任的 SSL 证书**
> 自签名证书会导致飞书客户端拒绝连接（TLS 握手失败），表现为"无法获取服务信息"。必须使用正式签名的证书（如腾讯云、阿里云、Let's Encrypt 等）。

### 部署清单

#### 1. 前置准备

- [ ] 一台有公网 IP 的服务器
- [ ] 已安装 Node.js（推荐 v18+ LTS）
- [ ] 已安装 MySQL（用于业务数据，不是项目依赖）
- [ ] 一个域名，A 记录指向服务器公网 IP
- [ ] SSL 证书（Nginx 格式），覆盖主域名和 www 子域名

#### 2. 克隆项目并安装依赖

```bash
# 选择部署目录
sudo mkdir -p /opt/feishu-connector
sudo chown $USER:$USER /opt/feishu-connector
cd /opt/feishu-connector

git clone https://github.com/Yizhixiaomiao/feishu_data_connector.git .
npm install
cd client && npm install && cd ..
```

#### 3. 构建前端

```bash
cd client && npm run build && cd ..
```

构建产物在 `client/dist/` 目录。

#### 4. 配置 SSL 证书

将证书文件放到项目 `certs/` 目录下（文件名必须为 `server.crt` 和 `server.key`）：

```bash
mkdir -p certs

# 腾讯云 Nginx 证书示例：
# 解压后将 bundle.crt 和 key 复制为 server.crt 和 server.key
cp your_domain_bundle.crt certs/server.crt
cp your_domain.key certs/server.key
chmod 600 certs/server.key
```

> **证书格式说明：** 腾讯云/阿里云申请的免费 SSL 证书选择 **Nginx** 格式下载，会包含 `.crt`（或 `.pem`）和 `.key` 两个文件。`.crt` 文件通常已包含中间证书（bundle），直接使用即可。

#### 5. 配置环境变量

```bash
cat > .env << 'EOF'
HOST=0.0.0.0
PORT=3000
HTTPS_PORT=3001
SECRET_KEY=<随机生成的密钥>
SQLITE_PATH=./data/connections.db
CORS_ORIGIN=*
NODE_ENV=production
EOF

# 创建数据目录
mkdir -p data
```

> **SECRET_KEY 生成：** `openssl rand -hex 32`，用于飞书请求签名验证，发布后必须设置。

#### 6. 更新 meta.json

修改 `public/meta.json` 中的 `dataSourceConfigUiUri` 为你的 HTTPS 域名和端口：

```json
{
  "extraData": {
    "dataSourceConfigUiUri": "https://your-domain.com:3001"
  }
}
```

> **端口说明：** 本项目默认 HTTP 监听 3000 端口，HTTPS 监听 3001 端口。如果使用 Nginx 反向代理（推荐），可以将 443 端口代理到 3001，这样 URL 中不需要带端口号。

#### 7. 启动服务

```bash
node server/index.js
```

服务会同时启动 HTTP（3000）和 HTTPS（3001）两个端口。

#### 8. 使用 systemd 管理进程（推荐）

```bash
sudo cat > /etc/systemd/system/feishu-connector.service << EOF
[Unit]
Description=Feishu Data Connector
After=network.target

[Service]
Type=simple
User=$USER
WorkingDirectory=/opt/feishu-connector
EnvironmentFile=/opt/feishu-connector/.env
ExecStart=$(which node) server/index.js
Restart=on-failure
RestartSec=10
StandardOutput=journal
StandardError=journal

[Install]
WantedBy=multi-user.target
EOF

sudo systemctl daemon-reload
sudo systemctl enable feishu-connector
sudo systemctl start feishu-connector

# 查看状态和日志
sudo systemctl status feishu-connector
sudo journalctl -u feishu-connector -f
```

#### 9. 配置 Nginx 反向代理（推荐，去掉端口号）

如果希望 URL 不带端口号（如 `https://your-domain.com` 而不是 `https://your-domain.com:3001`），可以用 Nginx 代理：

```bash
sudo apt-get install -y nginx

sudo cat > /etc/nginx/sites-available/feishu-connector << 'EOF'
server {
    listen 443 ssl;
    server_name your-domain.com;

    ssl_certificate     /path/to/your/cert/server.crt;
    ssl_certificate_key /path/to/your/cert/server.key;

    location / {
        proxy_pass https://127.0.0.1:3001;
        proxy_set_header Host $host;
        proxy_set_header X-Real-IP $remote_addr;
        proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;
        proxy_set_header X-Forwarded-Proto $scheme;
    }

    # HTTP 重定向
    location / {
        if ($scheme = http) {
            return 301 https://$host$request_uri;
        }
    }
}

server {
    listen 80;
    server_name your-domain.com;
    return 301 https://$host$request_uri;
}
EOF

sudo ln -sf /etc/nginx/sites-available/feishu-connector /etc/nginx/sites-enabled/
sudo nginx -t && sudo systemctl reload nginx
```

使用 Nginx 代理后，`meta.json` 中的 `dataSourceConfigUiUri` 改为：

```json
{
  "extraData": {
    "dataSourceConfigUiUri": "https://your-domain.com"
  }
}
```

重启服务使配置生效：

```bash
sudo systemctl restart feishu-connector
```

#### 10. 防火墙配置

```bash
# 如果使用 Nginx 代理（推荐），只需开放 80 和 443
sudo ufw allow 80/tcp
sudo ufw allow 443/tcp

# 如果直接访问，需要开放 3001 端口
sudo ufw allow 3001/tcp
```

---

## 换服务器迁移指南

从一台服务器迁移到另一台服务器，只需以下步骤：

### 1. 备份数据

```bash
# 连接配置数据（SQLite 文件）
cp /opt/feishu-connector/data/connections.db ./connections.db.bak

# SSL 证书
cp -r /opt/feishu-connector/certs/ ./certs.bak/

# 环境变量
cp /opt/feishu-connector/.env ./env.bak
```

### 2. 新服务器部署

1. 在新服务器上安装 Node.js
2. 克隆项目到新服务器
3. 安装依赖：`npm install && cd client && npm install && cd ..`
4. 构建前端：`cd client && npm run build && cd ..`
5. 恢复备份数据：
   ```bash
   cp connections.db.bak data/connections.db
   cp -r certs.bak/* certs/
   cp env.bak .env
   ```
6. 更新 DNS 解析，将域名指向新服务器 IP
7. 启动服务：`node server/index.js` 或通过 systemd 启动

### 3. DNS 切换注意事项

- DNS 生效需要时间（通常几分钟到几小时），建议在旧服务器停止前先在新服务器启动并测试
- 可以用 `curl -sk https://your-domain.com/meta.json` 验证新服务器是否正常
- 确认新服务器正常后，再停止旧服务器

---

## 已修复的关键问题

以下问题在实际部署中遇到过，已在代码中修复，换服务器部署时不再需要手动修改：

### 1. API 响应 `msg` 字段格式

- **问题：** 飞书 SDK 期望 `msg` 是**纯字符串**，但代码返回的是 `{"zh":"成功","en":"success"}` 对象
- **错误表现：** `json unmarshal err: ReadString: expects " or n, but found {`
- **修复位置：** `server/routes/connections.js`、`table-meta.js`、`records.js`、`index.js`
- **修复方式：** 所有 `msg` 字段改为纯字符串（成功时 `""`，错误时直接中文字符串）

### 2. 前端点"下一步"无法加载数据库列表

- **问题：** `ConnectionStep` 点击"下一步"时只传了表单值（没有 `id`），`TableStep` 检查 `!connection.id` 后直接跳过，不发起 API 请求
- **错误表现：** 选择数据库和表时显示 "No data"，Network 中没有 `/api/connections/.../databases` 请求
- **修复位置：** `client/src/steps/ConnectionStep.tsx` → `handleNext` 方法
- **修复方式：** 测试连接成功后，先调用 `saveConnection` 获取 `id`，再传给下一步

### 3. 数据库下拉框不自动选中

- **问题：** 用户在 Step 1 未填写"默认数据库"时，`selectedDb` 为空，不会自动选择唯一的数据库
- **修复位置：** `client/src/steps/TableStep.tsx` → `loadDatabases` 方法
- **修复方式：** 只有一个数据库时自动选中；改用 Ant Design `options` 属性渲染下拉项（更可靠）

---

## 飞书多维表格调试

1. 打开一个拥有管理权限的飞书多维表格
2. 左下角进入「连接器」页面，点击「从其他数据源同步」
3. 点击「自定义同步应用」，在「应用服务地址」中填入你的 HTTPS 地址（如 `https://your-domain.com:3001`）
4. 调试模式下，Verification Token 填入你的 `SECRET_KEY`
5. 点击运行即可看到前端配置界面

## 字段类型映射

| MySQL 类型 | 飞书字段类型 | 说明 |
|---|---|---|
| TINYINT(1), BOOLEAN | 复选框 | 0/1 → true/false |
| TINYINT, SMALLINT, INT, BIGINT | 数字 | 整数格式 |
| FLOAT, DOUBLE, DECIMAL | 数字 | 保留2位小数 |
| VARCHAR, CHAR, TEXT, JSON | 多行文本 | |
| DATE | 日期 | yyyy/MM/dd |
| DATETIME, TIMESTAMP | 日期 | yyyy/MM/dd HH:mm |
| ENUM | 单选 | |
| SET | 多选 | 逗号分割 |
| BLOB, BINARY | — | 不支持同步 |

## 常见问题

**Q: 飞书提示"无法获取服务信息"**
A: 证书不受信任（自签名证书）或 DNS 未正确解析。必须使用正式签名的 SSL 证书，并确保域名 A 记录指向正确的 IP。

**Q: 连接 MySQL 报错 `ER_ACCESS_DENIED_ERROR`**
A: 检查用户名密码是否正确，确认 MySQL 用户有远程连接权限：`GRANT ALL ON *.* TO 'user'@'%' IDENTIFIED BY 'password';`

**Q: 飞书调试时前端页面空白**
A: 检查 meta.json 中的 `dataSourceConfigUiUri` 是否为正确的 HTTPS 地址，确保前端已构建并可通过该地址访问。同时检查浏览器控制台是否有 Mixed Content 拦截警告。

**Q: 签名验证失败**
A: 确认后端 `SECRET_KEY` 与飞书调试入口填写的 Verification Token 一致。

**Q: 同步数据不完整**
A: 检查字段映射中是否有字段被标记为跳过，BLOB/BINARY 类型字段会自动跳过。

## 技术栈

- 后端：Node.js + Express + mysql2 + sql.js
- 前端：React 18 + TypeScript + Vite + Ant Design
- 数据库连接配置存储：SQLite (sql.js)
