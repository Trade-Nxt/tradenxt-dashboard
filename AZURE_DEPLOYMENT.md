# TradeNxt Admin Dashboard - Azure Deployment Guide

## 🚀 Quick Deploy

```bash
az login

az staticwebapp create \
  --name tradenxt-dashboard \
  --resource-group tradenxt-rg \
  --location eastus2 \
  --source https://github.com/YOUR_USERNAME/tradenxt \
  --branch main \
  --app-location "/tradenxt-dashboard" \
  --output-location "dist" \
  --login-with-github
```

## 📝 GitHub Secrets

Add to repository secrets:
- `AZURE_STATIC_WEB_APPS_API_TOKEN` - Get from Azure portal
- `VITE_API_URL` - Backend API URL (e.g., https://tradenxt-api.azurewebsites.net/api/v1)

## 🔧 Environment Variables

Create `.env.production`:

```env
VITE_API_URL=https://tradenxt-api.azurewebsites.net/api/v1
VITE_APP_NAME=TradeNxt Admin
VITE_APP_VERSION=1.0.0
```

## 🏗️ Build

```bash
npm run build
```

## 🐳 Docker Deploy (Alternative)

```bash
docker build -t tradenxt-dashboard .
docker run -p 80:80 tradenxt-dashboard
```

## 💰 Cost

- **Static Web Apps (Free)**: ₹0/month
- **Static Web Apps (Standard)**: ₹700/month

## 🔒 Security

```bash
az staticwebapp update \
  --name tradenxt-dashboard \
  --resource-group tradenxt-rg \
  --https-only true
```

## 🌐 Custom Domain

```bash
az staticwebapp hostname set \
  --name tradenxt-dashboard \
  --resource-group tradenxt-rg \
  --hostname admin.yourdomain.com
```

## 🧪 Test

```bash
APP_URL=$(az staticwebapp show \
  --name tradenxt-dashboard \
  --resource-group tradenxt-rg \
  --query "defaultHostname" -o tsv)

curl https://$APP_URL
```
