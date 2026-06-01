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
- 公网可访问的部署地址（飞书 Base 服务需要调用插件接口）

## 项目结构

```
feishu-data-connector/
├── server/                  # 后端 Express 服务
│   ├── index.js             # 服务入口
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

## 部署指南

### 环境变量配置

| 变量 | 默认值 | 说明 |
|---|---|---|
| `PORT` | 3000 | 后端服务监听端口 |
| `SECRET_KEY` | 空 | 飞书请求签名密钥，发布时必须设置 |
| `SQLITE_PATH` | ./data/connections.db | SQLite 数据库文件路径 |
| `CORS_ORIGIN` | * | CORS 允许的来源 |
| `NODE_ENV` | - | 生产环境设为 `production` |

建议创建 `.env` 文件管理环境变量（已加入 .gitignore 不会提交）：

```env
PORT=3000
SECRET_KEY=your_secret_key_here
SQLITE_PATH=./data/connections.db
CORS_ORIGIN=*
NODE_ENV=production
```

---

### Linux 部署

以下以 Ubuntu 22.04 为例，其他发行版类似。

#### 1. 安装 Node.js

```bash
# 使用 NodeSource 安装 Node.js 20.x LTS
curl -fsSL https://deb.nodesource.com/setup_20.x | sudo -E bash -
sudo apt-get install -y nodejs

# 验证
node --version   # v20.x.x
npm --version    # 10.x.x
```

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

#### 4. 配置后端提供前端静态文件

构建完成后，需要让后端服务同时提供前端文件。修改 `server/index.js`，在现有静态文件中间件之后添加：

```javascript
// 在 app.use(express.static(path.join(__dirname, '../public'))); 之后添加：
app.use(express.static(path.join(__dirname, '../client/dist')));
```

或者使用 Nginx 反向代理分别提供前后端（推荐，见下方 Nginx 配置）。

#### 5. 配置环境变量

```bash
cat > /opt/feishu-connector/.env << 'EOF'
PORT=3000
SECRET_KEY=your_secret_key_here
SQLITE_PATH=/opt/feishu-connector/data/connections.db
CORS_ORIGIN=*
NODE_ENV=production
EOF
```

#### 6. 使用 systemd 管理服务（推荐）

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

# 加载并启动服务
sudo systemctl daemon-reload
sudo systemctl enable feishu-connector
sudo systemctl start feishu-connector

# 查看状态
sudo systemctl status feishu-connector

# 查看日志
sudo journalctl -u feishu-connector -f
```

#### 7. 配置 Nginx 反向代理 + HTTPS（推荐）

飞书要求插件服务使用 HTTPS。

```bash
sudo apt-get install -y nginx certbot python3-certbot-nginx
```

创建 Nginx 配置：

```bash
sudo cat > /etc/nginx/sites-available/feishu-connector << 'EOF'
server {
    listen 80;
    server_name your-domain.com;

    # 前端静态文件
    location / {
        root /opt/feishu-connector/client/dist;
        index index.html;
        try_files $uri $uri/ /index.html;
    }

    # 后端 API 代理
    location /api/ {
        proxy_pass http://127.0.0.1:3000;
        proxy_set_header Host $host;
        proxy_set_header X-Real-IP $remote_addr;
        proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;
        proxy_set_header X-Forwarded-Proto $scheme;
    }

    # meta.json
    location /meta.json {
        proxy_pass http://127.0.0.1:3000;
    }
}
EOF

sudo ln -sf /etc/nginx/sites-available/feishu-connector /etc/nginx/sites-enabled/
sudo nginx -t && sudo systemctl reload nginx
```

申请 HTTPS 证书：

```bash
sudo certbot --nginx -d your-domain.com
```

Certbot 会自动修改 Nginx 配置启用 HTTPS 并设置自动续期。

#### 8. 更新 meta.json

部署完成后，修改 `public/meta.json` 中的 `dataSourceConfigUiUri` 为你的前端实际访问地址：

```json
{
  "extraData": {
    "dataSourceConfigUiUri": "https://your-domain.com"
  }
}
```

重启服务：

```bash
sudo systemctl restart feishu-connector
```

---

### Windows Server 部署

以下以 Windows Server 2019/2022 为例。

#### 1. 安装 Node.js

```powershell
# 下载 Node.js LTS 安装包
# 访问 https://nodejs.org/ 下载 Windows Installer (.msi)
# 或使用 winget 安装：
winget install OpenJS.NodeJS.LTS

# 安装完成后重新打开终端，验证
node --version
npm --version
```

#### 2. 克隆项目并安装依赖

```powershell
# 选择部署目录
cd C:\
mkdir feishu-connector
cd feishu-connector

git clone https://github.com/Yizhixiaomiao/feishu_data_connector.git .
npm install
cd client
npm install
cd ..
```

#### 3. 构建前端

```powershell
cd client
npm run build
cd ..
```

#### 4. 配置环境变量

在项目根目录创建 `.env` 文件：

```powershell
@"
PORT=3000
SECRET_KEY=your_secret_key_here
SQLITE_PATH=C:\feishu-connector\data\connections.db
CORS_ORIGIN=*
NODE_ENV=production
"@ | Out-File -Encoding utf8 .env
```

#### 5. 使用 PM2 管理进程（推荐）

PM2 是 Node.js 进程管理器，支持自动重启、日志管理、开机自启。

```powershell
# 安装 PM2
npm install -g pm2 pm2-windows-startup

# 安装 Windows 服务（需要管理员权限）
pm2-startup install

# 启动应用
pm2 start server/index.js --name feishu-connector

# 设置开机自启
pm2 save

# 常用命令
pm2 status                    # 查看进程状态
pm2 logs feishu-connector     # 查看日志
pm2 restart feishu-connector  # 重启
pm2 stop feishu-connector     # 停止
pm2 delete feishu-connector   # 删除
```

> 注意：Windows 上 PM2 的 `pm2-startup` 需要以管理员权限运行 PowerShell。如果 `pm2-startup` 不可用，可使用下方的 NSSM 方案。

#### 6. 替代方案：使用 NSSM 注册为 Windows 服务

如果 PM2 开机自启有问题，可以使用 NSSM（Non-Sucking Service Manager）：

```powershell
# 下载 NSSM
# 访问 https://nssm.cc/download 下载并解压

# 安装服务（管理员权限 PowerShell）
nssm install FeishuConnector

# 在弹出的 GUI 中配置：
# Path: C:\Program Files\nodejs\node.exe
# Arguments: C:\feishu-connector\server\index.js
# Startup directory: C:\feishu-connector
# I/O 标签页设置日志输出文件

# 或使用命令行配置：
nssm set FeishuConnector AppDirectory C:\feishu-connector
nssm set FeishuConnector AppParameters server/index.js
nssm set FeishuConnector StartServiceAsUser .\YourUser
nssm set FeishuConnector AppStdout C:\feishu-connector\logs\stdout.log
nssm set FeishuConnector AppStderr C:\feishu-connector\logs\stderr.log

# 启动服务
nssm start FeishuConnector

# 常用命令
nssm status FeishuConnector    # 查看状态
nssm restart FeishuConnector   # 重启
nssm stop FeishuConnector      # 停止
nssm remove FeishuConnector    # 删除服务
```

#### 7. 配置 IIS 反向代理 + HTTPS（推荐）

飞书要求插件服务使用 HTTPS。Windows Server 上可使用 IIS 作为反向代理。

**安装 IIS 和必要模块：**

```powershell
# 安装 IIS（管理员 PowerShell）
Install-WindowsFeature -name Web-Server -IncludeManagementTools

# 下载并安装 URL Rewrite 模块
# https://www.iis.net/downloads/microsoft/url-rewrite

# 下载并安装 Application Request Routing (ARR)
# https://www.iis.net/downloads/microsoft/application-request-routing

# 启用 ARR 代理功能
Set-WebConfigurationProperty -pspath 'MACHINE/WEBROOT/APPHOST' -filter "system.webServer/proxy" -name "enabled" -value "True"
```

**配置 IIS 站点：**

```powershell
# 创建站点目录
mkdir C:\inetpub\feishu-connector

# 将前端构建产物复制到 IIS 目录
Copy-Item C:\feishu-connector\client\dist\* C:\inetpub\feishu-connector\ -Recurse

# 创建 web.config 配置反向代理
@"
<?xml version="1.0" encoding="UTF-8"?>
<configuration>
  <system.webServer>
    <rewrite>
      <rules>
        <rule name="API Proxy" stopProcessing="true">
          <match url="^api/(.*)" />
          <action type="Rewrite" url="http://localhost:3000/api/{R:1}" />
          <serverVariables>
            <set name="HTTP_X_FORWARDED_PROTO" value="https" />
          </serverVariables>
        </rule>
        <rule name="Meta Proxy" stopProcessing="true">
          <match url="^meta.json" />
          <action type="Rewrite" url="http://localhost:3000/meta.json" />
        </rule>
        <rule name="SPA Fallback" stopProcessing="true">
          <match url=".*" />
          <conditions logicalGrouping="MatchAll">
            <add input="{REQUEST_FILENAME}" matchType="IsFile" negate="true" />
            <add input="{REQUEST_FILENAME}" matchType="IsDirectory" negate="true" />
          </conditions>
          <action type="Rewrite" url="/index.html" />
        </rule>
      </rules>
    </rewrite>
    <staticContent>
      <mimeMap fileExtension=".json" mimeType="application/json" />
    </staticContent>
  </system.webServer>
</configuration>
"@ | Out-File -Encoding utf8 C:\inetpub\feishu-connector\web.config

# 在 IIS 中创建站点（使用 IIS 管理器或命令行）
Import-Module WebAdministration
New-Website -Name "FeishuConnector" -Port 80 -PhysicalPath "C:\inetpub\feishu-connector"
```

**配置 HTTPS 证书：**

```powershell
# 方式1：使用 Let's Encrypt（推荐）
# 安装 win-acme: https://www.win-acme.com/
# 运行 wacs.exe 按向导申请证书

# 方式2：使用自签名证书（仅测试用）
New-SelfSignedCertificate -DnsName "your-server.com" -CertStoreLocation "cert:\LocalMachine\My"

# 方式3：导入已有证书
# 在 IIS 管理器中绑定 HTTPS 443 端口并选择证书
```

#### 8. 更新 meta.json

修改 `public/meta.json` 中的 `dataSourceConfigUiUri`：

```json
{
  "extraData": {
    "dataSourceConfigUiUri": "https://your-server.com"
  }
}
```

重启服务：

```powershell
pm2 restart feishu-connector
# 或
nssm restart FeishuConnector
```

---

### 防火墙配置

**Linux (UFW)：**

```bash
sudo ufw allow 80/tcp
sudo ufw allow 443/tcp
# 不需要开放 3000 端口，Nginx 已做反向代理
```

**Windows Server：**

```powershell
# 开放 HTTP/HTTPS 端口
New-NetFirewallRule -DisplayName "HTTP" -Direction Inbound -Protocol TCP -LocalPort 80 -Action Allow
New-NetFirewallRule -DisplayName "HTTPS" -Direction Inbound -Protocol TCP -LocalPort 443 -Action Allow
# 不需要开放 3000 端口，IIS 已做反向代理
```

---

## 飞书多维表格调试

1. 打开一个拥有管理权限的飞书多维表格
2. 左下角进入「连接器」页面，点击「从其他数据源同步」
3. 点击「自定义同步应用」，在「应用服务地址」中填入你的服务地址（如 `https://your-domain.com`）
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

**Q: 连接 MySQL 报错 `ER_ACCESS_DENIED_ERROR`**
A: 检查用户名密码是否正确，确认 MySQL 用户有远程连接权限：`GRANT ALL ON *.* TO 'user'@'%' IDENTIFIED BY 'password';`

**Q: 飞书调试时前端页面空白**
A: 检查 meta.json 中的 `dataSourceConfigUiUri` 是否为正确的 HTTPS 地址，确保前端已构建并可通过该地址访问。

**Q: 签名验证失败**
A: 确认后端 `SECRET_KEY` 与飞书调试入口填写的 Verification Token 一致。

**Q: 同步数据不完整**
A: 检查字段映射中是否有字段被标记为跳过，BLOB/BINARY 类型字段会自动跳过。

## 技术栈

- 后端：Node.js + Express + mysql2 + sql.js
- 前端：React 18 + TypeScript + Vite + Ant Design
- 数据库连接配置存储：SQLite (sql.js)
