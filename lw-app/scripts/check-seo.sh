#!/bin/sh
# Run inside the frontend nginx image in an isolated test container.
set -eu
nginx -t
nginx
base=http://127.0.0.1
wget -qO- "$base/" | grep -q 'canonical" href="https://learnword.online/"'
wget -qO- "$base/about" >/tmp/about
grep -q '<title>About Learn Word' /tmp/about
grep -q 'canonical" href="https://learnword.online/about"' /tmp/about
for route in register login confirm forgot-password reset-password explore collections shared/collections/test collections/1 review/1 coach-diagnostics/1; do
  wget -qO- "$base/$route?code=test" >/tmp/page
  grep -q 'noindex, nofollow' /tmp/page
  ! grep -q canonical /tmp/page || exit 1
done
for route in missing missing.js about/missing collections/1/missing private.html; do
  wget -S -O /dev/null "$base/$route" 2>&1 | grep -q '404 Not Found'
done
for route in about/ index.html about.html; do
  wget -S -O /dev/null "$base/$route" 2>&1 | grep -q '301 Moved'
done
wget -qO- "$base/robots.txt" | grep -q sitemap.xml
wget -qO- "$base/sitemap.xml" | grep -q /about
echo 'SEO HTTP checks passed'
