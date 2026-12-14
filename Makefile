all: up

up:
	docker compose up -d --build --wait --wait-timeout 240

down:
	docker compose down

stop:
	docker compose stop

clean:
	docker compose down --remove-orphans

re: down up

.PHONY: all up down stop clean