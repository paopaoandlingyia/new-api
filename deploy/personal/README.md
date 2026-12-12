# 自用 New API

此配置使用单个应用容器，SQLite 数据库和日志保存在部署目录的 `data/` 下。
默认仅在本机监听。以下命令均在服务器的部署目录中执行。

## 首次部署

1. 将 `compose.yaml` 和 `.env.example` 复制到专用的部署目录。复制 `.env.example` 为
   `.env`，将文件权限设为 `600`，并确认镜像地址和版本。使用私有镜像时先登录 GHCR。
2. 分别运行两次 `openssl rand -hex 32`，将两个结果分别填入
   `NEW_API_PERSONAL_SESSION_SECRET` 和 `NEW_API_PERSONAL_CRYPTO_SECRET`。
   迁移现有实例时沿用原有密钥。
3. 保持 `NEW_API_PERSONAL_BIND_ADDRESS=127.0.0.1`，运行以下命令。

```sh
docker compose up -d
docker compose ps
docker compose logs --tail=100
```

通过 SSH 隧道访问默认端口 `3211`，完成管理员初始化，启用自用模式并关闭注册。
此配置使用 HTTP 和 `SESSION_COOKIE_SECURE=false`，请勿将 HTTP 端口直接暴露到公网。

## 迁移

在旧实例执行 `docker compose stop` 后，安全传输 `.env`、`compose.yaml` 和完整的
`data/` 目录，包括可能存在的 SQLite `-wal` 和 `-shm` 文件。备份中包含密钥、账号和
渠道信息，应限制访问。

在新服务器确认文件权限和镜像版本，再执行上述启动命令。核对管理员登录、渠道配置和
历史记录，按需更新服务器地址和客户端配置。保持旧实例停止，避免两份数据库分别写入。
