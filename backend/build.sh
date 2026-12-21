#!/usr/bin/env bash
# Render runs this on every deploy (Build Command: ./build.sh, Root Directory: backend).
set -o errexit

pip install -r requirements.txt
python manage.py collectstatic --no-input
python manage.py migrate --no-input
python manage.py ensure_admin
