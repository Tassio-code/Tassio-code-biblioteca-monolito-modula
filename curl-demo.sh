#!/usr/bin/env bash
# Mesmo roteiro do requisicoes.http, em curl. Uso: bash curl-demo.sh
B=http://localhost:8000; J='Content-Type: application/json'
set -x
curl -s -X POST $B/livros -H "$J" -d '{"titulo":"Dom Casmurro","autor":"Machado de Assis"}'; echo
curl -s -X POST $B/membros -H "$J" -d '{"nome":"Ana","email":"ana@email.com"}'; echo
curl -s $B/livros; echo
curl -s -X POST $B/emprestimos -H "$J" -d '{"livro_id":1,"membro_id":1}'; echo
curl -s $B/livros; echo
curl -s -w ' HTTP %{http_code}' -X POST $B/emprestimos -H "$J" -d '{"livro_id":1,"membro_id":1}'; echo
curl -s -X POST $B/emprestimos/1/devolucao; echo
curl -s -w ' HTTP %{http_code}' -X POST $B/emprestimos/1/devolucao; echo
curl -s -w ' HTTP %{http_code}' -X POST $B/emprestimos -H "$J" -d '{"livro_id":99,"membro_id":1}'; echo
