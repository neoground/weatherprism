#!/bin/bash
# Image must contain upstream WeeWX, MariaDB server and python3-pymysql.
set -euo pipefail
cid=$(docker run --network none -d "$1" sleep infinity)
trap 'docker rm -f "$cid" >/dev/null' EXIT
docker cp tests/bench.py "$cid:/tmp/benchmark.py"
docker exec "$cid" mkdir /tmp/lab
docker cp bin "$cid:/tmp/lab/bin"
docker exec "$cid" bash -ec '
touch /tmp/wp-disposable
mariadb-install-db --user=mysql --datadir=/tmp/lab-db >/dev/null
mkdir -p /run/mysqld
chown mysql /run/mysqld
'
docker exec -d "$cid" mariadbd --user=mysql --datadir=/tmp/lab-db --bind-address=127.0.0.1
docker exec -i "$cid" bash -ec '
for i in {1..30}; do mariadb-admin ping >/dev/null 2>&1 && break; sleep 1; done
mariadb
' <<'SQL'
CREATE DATABASE wp_lab;
CREATE USER 'wp_lab'@'127.0.0.1';
GRANT ALL ON wp_lab.* TO 'wp_lab'@'127.0.0.1';
SQL
docker exec -w /tmp/lab -e PYTHONPATH=/usr/share/weewx "$cid" python3 /tmp/benchmark.py 10 1 10 --maria
