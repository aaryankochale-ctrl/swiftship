# Step-by-Step AWS Setup Guide (RDS MySQL + EC2 Django Backend + Vercel Frontend)

This beginner-friendly guide walks you through hosting the **SwiftShip Django REST Backend** on **AWS EC2** and the **MySQL Database (`courier_db`)** on **AWS RDS**, then connecting them to your **Vercel** frontend (`https://swiftship-6xuk.vercel.app/`).

```
[ Browser / Vercel Frontend ]
        │ HTTPS (JWT + Google Token)
        ▼
[ AWS EC2 (Nginx + Gunicorn + Django API) ]
        │ Port 3306 (MySQL / PyMySQL)
        ▼
[ AWS RDS (MySQL: courier_db) ]
```

---

## Part 1: Create Your MySQL Database on AWS RDS (Free Tier)

1. Sign in to the **AWS Management Console** (<https://console.aws.amazon.com/>) and select a region close to your users (for example, `ap-south-1` Mumbai).
2. In the search bar, type **RDS** and open **Aurora and RDS**.
3. Click **Create database**.
4. Choose:
   - **Creation method:** `Standard create`
   - **Engine type:** `MySQL` (MySQL 8.0 or 8.4)
   - **Templates:** `Free tier`
5. Under **Settings**:
   - **DB instance identifier:** `swiftship-mysql`
   - **Master username:** `admin`
   - **Master password:** Create a strong password (no spaces; save this safely for `DB_PASSWORD`).
6. Under **Connectivity**:
   - Keep **Compute resource:** `Don't connect to an EC2 compute resource` for now (or link later).
   - **Public access:** Choose `No` for maximum security if connecting only from EC2 in the same VPC (or `Yes` only while testing from your PC, restricted to your IP).
   - **VPC security group:** Choose `Create new` -> name it `swiftship-rds-sg`.
7. Open **Additional configuration**:
   - **Initial database name:** `courier_db`
8. Click **Create database**. Wait 3–5 minutes until status shows **Available**.
9. Click your `swiftship-mysql` database -> copy the **Endpoint** under *Connectivity & security* (looks like `swiftship-mysql.xxxxxx.ap-south-1.rds.amazonaws.com`). This becomes your `DB_HOST`.

---

## Part 2: Launch an AWS EC2 Server (Ubuntu Free Tier)

1. In the AWS Console search bar, search **EC2** and click **Launch instance**.
2. Configure the instance:
   - **Name:** `swiftship-backend-ec2`
   - **OS Image (AMI):** `Ubuntu Server 24.04 LTS`
   - **Instance type:** `t2.micro` or `t3.micro` (Free tier eligible)
   - **Key pair:** Click **Create new key pair** -> name it `swiftship-key`, type `RSA`, format `.pem` -> download `swiftship-key.pem` safely.
3. Under **Network settings** -> **Firewall (security groups)**:
   - Check **Allow SSH traffic from** -> `My IP`
   - Check **Allow HTTP traffic from the internet** (Port 80)
   - Check **Allow HTTPS traffic from the internet** (Port 443)
4. Click **Launch instance**.
5. Once **Instance state** is `Running`, copy the **Public IPv4 address** (or Elastic IP if attached).

---

## Part 3: Allow EC2 to Talk to AWS RDS (Port 3306)

1. Go back to **EC2 -> Security Groups** and open the `swiftship-rds-sg` security group you created for RDS.
2. Click **Edit inbound rules -> Add rule**:
   - **Type:** `MYSQL/Aurora` (Port `3306`)
   - **Source:** Choose `Custom`, then type/select your **EC2 instance's Security Group** (for example `launch-wizard-1`).
3. Click **Save rules**.
   *(Now only your EC2 server can connect to your MySQL database — the public internet cannot reach port 3306.)*

---

## Part 4: Deploy Django Backend on EC2

1. Connect to your EC2 server from your computer terminal:
   ```bash
   chmod 400 ~/Downloads/swiftship-key.pem
   ssh -i ~/Downloads/swiftship-key.pem ubuntu@YOUR_EC2_PUBLIC_IP
   ```
2. Install Python, Nginx, and Git on Ubuntu:
   ```bash
   sudo apt update && sudo apt upgrade -y
   sudo apt install -y python3-pip python3-venv nginx git certbot python3-certbot-nginx
   ```
3. Clone your GitHub repository:
   ```bash
   git clone https://github.com/aaryankochale-ctrl/swiftship.git /home/ubuntu/swiftship
   cd /home/ubuntu/swiftship/backend
   ```
4. Create the Python virtual environment and install dependencies:
   ```bash
   python3 -m venv .venv
   source .venv/bin/activate
   pip install --upgrade pip
   pip install -r requirements.txt
   ```
5. Create `backend/.env` from `backend/.env.example`:
   ```bash
   cp .env.example .env
   nano .env
   ```
   Fill in your real values (press `Ctrl+O`, `Enter`, `Ctrl+X` to save):
   ```dotenv
   DJANGO_SECRET_KEY=<generate with: python3 -c "import secrets; print(secrets.token_urlsafe(50))">
   DJANGO_DEBUG=False
   DJANGO_ALLOWED_HOSTS=api.yourdomain.com,YOUR_EC2_PUBLIC_IP,localhost,127.0.0.1

   DB_ENGINE=django.db.backends.mysql
   DB_NAME=courier_db
   DB_USER=admin
   DB_PASSWORD=YOUR_RDS_PASSWORD
   DB_HOST=swiftship-mysql.xxxxxx.ap-south-1.rds.amazonaws.com
   DB_PORT=3306

   GOOGLE_CLIENT_ID=YOUR_GOOGLE_CLIENT_ID.apps.googleusercontent.com

   JWT_ACCESS_TOKEN_LIFETIME_MINUTES=15
   JWT_REFRESH_TOKEN_LIFETIME_DAYS=7
   JWT_COOKIE_SECURE=True
   JWT_COOKIE_SAMESITE=None

   CORS_ALLOWED_ORIGINS=https://swiftship-6xuk.vercel.app,http://localhost:3000
   FRONTEND_URL=https://swiftship-6xuk.vercel.app
   ```
6. Run Django database migrations against AWS RDS, create an admin login, and seed sample records:
   ```bash
   python manage.py check
   python manage.py migrate
   python manage.py createsuperuser
   python manage.py seed_swiftship
   python manage.py collectstatic --noinput
   ```
7. Create a background systemd service so Gunicorn stays running forever:
   ```bash
   sudo nano /etc/systemd/system/swiftship.service
   ```
   Paste:
   ```ini
   [Unit]
   Description=SwiftShip Gunicorn Daemon
   After=network.target

   [Service]
   User=ubuntu
   Group=www-data
   WorkingDirectory=/home/ubuntu/swiftship/backend
   ExecStart=/home/ubuntu/swiftship/backend/.venv/bin/gunicorn --workers 3 --bind unix:/run/swiftship.sock swiftship_backend.wsgi:application

   [Install]
   WantedBy=multi-user.target
   ```
   Enable and start it:
   ```bash
   sudo systemctl daemon-reload
   sudo systemctl enable --now swiftship
   sudo systemctl status swiftship
   ```
8. Configure Nginx reverse proxy:
   ```bash
   sudo nano /etc/nginx/sites-available/swiftship
   ```
   Paste:
   ```nginx
   server {
       listen 80;
       server_name api.yourdomain.com YOUR_EC2_PUBLIC_IP;

       location / {
           include proxy_params;
           proxy_pass http://unix:/run/swiftship.sock;
       }
   }
   ```
   Enable Nginx:
   ```bash
   sudo ln -s /etc/nginx/sites-available/swiftship /etc/nginx/sites-enabled/
   sudo nginx -t
   sudo systemctl restart nginx
   ```
9. **Add Free HTTPS (Recommended for Vercel + Cookies):**
   Point a domain/subdomain `api.yourdomain.com` (`A` record) to your EC2 Public IP, then run:
   ```bash
   sudo certbot --nginx -d api.yourdomain.com
   ```
   Certbot automatically configures HTTPS on port 443 and auto-renews SSL certificates.

---

## Part 5: Connect Vercel Frontend to Your AWS Backend

1. Open your **Vercel Project -> Settings -> Environment Variables**.
2. Add/update:
   - `VITE_API_BASE_URL` = `https://api.yourdomain.com` *(your HTTPS EC2 API URL)*
   - `VITE_USE_BACKEND` = `true`
   - `VITE_GOOGLE_CLIENT_ID` = `<your Google OAuth Web Client ID>`
3. Trigger **Redeploy** in Vercel so Vite bundles the new `VITE_*` variables.
4. Test `https://api.yourdomain.com/api/health/` in your browser — it should return `{"status": "ok", "service": "swiftship-api"}`.
5. Sign in with Google on `https://swiftship-6xuk.vercel.app/` and confirm your new user and records appear inside AWS RDS `courier_db`!
