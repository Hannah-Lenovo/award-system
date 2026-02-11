# Award Selection System 🏆

SMB 团队 Award 评选系统 - 支持 AI 自动评分和多维度分析

## 功能

- **四个奖项类别**: Emerging Star, Individual Excellence, Leadership Excellence, Team Excellence
- **AI 自动评分**: 根据候选人资料自动分析打分
- **多维度分析**: 业绩贡献、创新突破、协作影响力、文化价值观、成长潜力
- **可视化排名**: 雷达图 + 排名列表
- **管理后台**: 确认 Winner、生成总结邮件

## 快速开始

### 1. 安装依赖

```bash
cd award-system
npm install
cd client && npm install && cd ..
```

### 2. 启动开发环境

```bash
npm run dev
```

- 前端: http://localhost:3000
- 后端: http://localhost:3001

### 3. 默认账号

- Admin: admin@smb.com / admin123

## 部署到 Vercel

### 方式一：一键部署

1. 将代码推送到 GitHub
2. 在 Vercel 导入项目
3. 设置环境变量:
   - `JWT_SECRET`: 自定义密钥

### 方式二：手动部署

```bash
# 构建前端
cd client && npm run build

# 启动生产服务
cd .. && npm start
```

## 技术栈

- **前端**: React + Tailwind CSS + Recharts
- **后端**: Node.js + Express
- **数据库**: SQLite (better-sqlite3)
- **认证**: JWT

## API 接口

| 方法 | 路径 | 说明 |
|------|------|------|
| POST | /api/register | 注册 |
| POST | /api/login | 登录 |
| POST | /api/nominations | 提交提名 |
| GET | /api/nominations | 获取提名列表 |
| GET | /api/rankings | 获取排名 |
| POST | /api/nominations/:id/winner | 确认 Winner |
| POST | /api/generate-summary | 生成总结 |

## 评分权重

| 维度 | Emerging Star | Individual | Leadership | Team |
|------|---------------|------------|------------|------|
| 业绩贡献 | 20% | 30% | 25% | 35% |
| 创新突破 | 20% | 20% | 15% | 20% |
| 协作影响力 | 15% | 20% | 25% | 25% |
| 文化价值观 | 15% | 15% | 20% | 15% |
| 成长潜力 | 30% | 15% | 15% | 5% |

## 邮件配置

总结邮件发送需要配置 SMTP:

```env
SMTP_HOST=smtp.example.com
SMTP_USER=smb-hr-comms@example.com
SMTP_PASS=your-password
```

---

Built for SMB Team 🚀
