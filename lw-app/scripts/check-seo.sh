#!/bin/sh
# Run inside the frontend nginx image in an isolated test container.
set -eu
nginx -t
nginx
origin=https://learnword.online
routes=/usr/share/nginx/html/seo-check.txt
test -s "$routes"

request() {
  echo "Checking $1"
  status=$(curl -sS --retry 3 --retry-connrefused -D /tmp/headers -o /tmp/page \
    -w '%{http_code}' "http://127.0.0.1$1")
  if [ "$status" != "$2" ]; then
    cat /tmp/headers >&2
    exit 1
  fi
}

redirect() {
  request "$1?utm_source=test&lang=en" 301
  tr -d '\r' </tmp/headers | grep -Fxq "Location: $2?utm_source=test&lang=en"
}

request /robots.txt 200
grep -Fq "Sitemap: $origin/sitemap.xml" /tmp/page
request /sitemap.xml 200
grep -o '<loc>[^<]*</loc>' /tmp/page | sort >/tmp/actual
sed "s|.*|<loc>$origin&</loc>|" "$routes" | sort >/tmp/expected
diff /tmp/expected /tmp/actual

while IFS= read -r route || [ -n "$route" ]; do
  request "$route" 200
  grep -iq '^Cache-Control: no-cache' /tmp/headers
  grep -iq '^Content-Type: text/html' /tmp/headers
  if grep -iq 'noindex' /tmp/headers /tmp/page; then exit 1; fi
  grep -Fq "rel=\"canonical\" href=\"$origin$route\"" /tmp/page
  test "$(grep -o 'rel="canonical"' /tmp/page | wc -l)" -eq 1
  test "$(grep -oE '<h1[ >]' /tmp/page | wc -l)" -eq 1
  grep -Eq '<main[ >]' /tmp/page
  grep -Fq 'href="/register"' /tmp/page
  slug=
  case "$route" in
    /ru/about) ;;
    /ru/?*)
      slug=${route#/ru/}
      grep -Fq '<html lang="ru"' /tmp/page
      grep -Fq '"@type":"WebPage"' /tmp/page
      if grep -Fq 'rel="alternate"' /tmp/page; then exit 1; fi
      ;;
  esac
  preview=$(grep -o 'property="og:image" content="[^"]*"' /tmp/page | cut -d '"' -f 4)
  case "$preview" in "$origin"/*) ;; *) exit 1 ;; esac
  request "${preview#"$origin"}" 200
  grep -iq '^Content-Type: image/png' /tmp/headers
  case "$route" in */) ;; *) redirect "$route/" "$route" ;; esac
  if [ -n "$slug" ]; then
    redirect "/ru-$slug.html" "$route"
    request "/$slug" 404
  fi
done <"$routes"

for route in register login forgot-password explore collections shared/collections/test collections/1 review/1 coach-diagnostics/1; do
  request "/$route?code=test" 200
  grep -iq '^X-Robots-Tag: noindex, nofollow' /tmp/headers
  grep -iq '^Cache-Control: no-cache' /tmp/headers
  grep -q 'noindex, nofollow' /tmp/page
  if grep -Eq 'rel="(canonical|alternate)"|application/ld\+json|property="og:|name="twitter:|<main[ >]|<h1[ >]' /tmp/page; then exit 1; fi
done
for route in profile restore confirm reset-password; do
  request "/$route" 200
  grep -iq '^X-Robots-Tag: noindex, nofollow' /tmp/headers
  grep -iq '^Cache-Control: no-store' /tmp/headers
  grep -iq '^Referrer-Policy: no-referrer' /tmp/headers
  grep -q 'noindex, nofollow' /tmp/page
done
for route in missing missing.js about/missing ru/missing collections/1/missing private.html seo-check.txt; do
  request "/$route" 404
done
for slug in english-flashcards spaced-repetition; do
  grep -Fxq "/ru/$slug" "$routes"
done
redirect /ru /ru/
redirect /index.html /
redirect /about.html /about
redirect /ru.html /ru/
redirect /ru-about.html /ru/about
echo 'SEO HTTP checks passed'
