all: up

up:
	docker compose up -d --build

down:
	docker compose down

stop:
	docker compose stop

clean:
	docker compose down --remove-orphans

re: down up

.PHONY: all up down stop clean