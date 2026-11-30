# Roteiro de demonstração em PowerShell (Windows). Uso: .\demo.ps1
# Respostas 4xx aparecem como erro em vermelho: é o comportamento esperado nos passos 6, 8 e 9.
$B = "http://localhost:8000"; $J = "application/json"
function Passo($n, $txt) { Write-Host "`n== $n. $txt" -ForegroundColor Cyan }
function Tenta($bloco) { try { & $bloco | ConvertTo-Json -Compress } catch { Write-Host ("HTTP " + $_.Exception.Response.StatusCode.value__ + " " + $_.ErrorDetails.Message) -ForegroundColor Yellow } }

Passo 1 "cadastrar livro";   Tenta { Invoke-RestMethod -Method Post -Uri "$B/livros" -ContentType $J -Body '{"titulo":"Dom Casmurro","autor":"Machado de Assis"}' }
Passo 2 "cadastrar membro";  Tenta { Invoke-RestMethod -Method Post -Uri "$B/membros" -ContentType $J -Body '{"nome":"Ana","email":"ana@email.com"}' }
Passo 3 "listar livros (disponivel: true)"; Tenta { Invoke-RestMethod -Uri "$B/livros" }
Passo 4 "emprestar -> 201";  Tenta { Invoke-RestMethod -Method Post -Uri "$B/emprestimos" -ContentType $J -Body '{"livro_id":1,"membro_id":1}' }
Passo 5 "listar livros (disponivel: false)"; Tenta { Invoke-RestMethod -Uri "$B/livros" }
Passo 6 "emprestar de novo -> 409"; Tenta { Invoke-RestMethod -Method Post -Uri "$B/emprestimos" -ContentType $J -Body '{"livro_id":1,"membro_id":1}' }
Passo 7 "devolver -> data_devolucao preenchida"; Tenta { Invoke-RestMethod -Method Post -Uri "$B/emprestimos/1/devolucao" }
Passo 8 "devolver de novo -> 409"; Tenta { Invoke-RestMethod -Method Post -Uri "$B/emprestimos/1/devolucao" }
Passo 9 "livro inexistente -> 404"; Tenta { Invoke-RestMethod -Method Post -Uri "$B/emprestimos" -ContentType $J -Body '{"livro_id":99,"membro_id":1}' }
