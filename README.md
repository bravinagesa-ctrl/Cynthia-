# Showcase – bids & orders for a small business

Django REST backend + React (Vite) frontend. Visitors need no account.
You (the owner) add products in the Django admin and get a phone notification
(via ntfy) whenever someone bids or orders.

## 1. Phone notifications (2 minutes, free)
1. Install the **ntfy** app (Android / iOS).
2. Subscribe to a long, secret topic name, e.g. `bravin-shop-8f3k29xq`.
3. Put that same name in `backend/.env` as `NTFY_TOPIC`.
Every new bid/order will now buzz your phone with a tap-to-open link.

## 2. Run the backend
```
cd backend
python -m venv venv && source venv/bin/activate     # Windows: venv\Scripts\activate
pip install -r requirements.txt
cp .env.example .env        # then edit it
python manage.py makemigrations shop
python manage.py migrate
python manage.py createsuperuser
python manage.py runserver
```
Owner panel: http://localhost:8000/admin/  (add products + photos, mark sold, update order status)

## 3. Run the frontend
```
cd frontend
npm install
cp .env.example .env
npm run dev
```
Open http://localhost:5173
If Vite starts on `http://localhost:5174` because port 5173 is busy, the backend
allows both development origins by default. Update `CORS_ORIGINS` in
`backend/.env` if you use a different frontend origin.

## Included extras
- Bids with minimum-raise rule and live "top bid" on each product
- Orders with quantity, delivery area and note
- WhatsApp "Chat" button on every product
- Categories, search, featured and "Sold" badges
- Anti-spam: rate limiting + hidden honeypot field
- Order/bid status you can change from admin (new, confirmed, done, cancelled)
- Phone notifications via ntfy (optional Telegram too)

Before going live: set DEBUG=False, a strong SECRET_KEY, your domain in
ALLOWED_HOSTS / CORS_ORIGINS, and serve media files (nginx or cloud storage).
