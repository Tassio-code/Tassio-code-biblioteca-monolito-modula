# Sequência de requisições em PowerShell (Windows). Uso: .\demo.ps1
# Pode ser rodado várias vezes: usa os ids devolvidos pela API e um e-mail novo a cada execução.
# Linhas amarelas com HTTP 409 / 404 nos passos 6, 8 e 9 são o comportamento esperado.
$B = "http://localhost:8000"; $J = "application/json"

function Passo($n, $txt) { Write-Host "`n== $n. $txt" -ForegroundColor Cyan }
function Tenta($bloco) {
    try {
        $r = & $bloco
        Write-Host (ConvertTo-Json -InputObject $r -Compress -Depth 5)
        return $r
    } catch {
        $resp = $_.Exception.Response
        if ($resp) { Write-Host ("HTTP " + [int]$resp.StatusCode + " " + $_.ErrorDetails.Message) -ForegroundColor Yellow }
        else { Write-Host "Sem conexao com a API em $B. Ela esta no ar? (docker compose up --build)" -ForegroundColor Red }
    }
}

$email = "ana" + (Get-Date -Format "HHmmss") + "@email.com"

Passo 1 "cadastrar livro (acervo)"
$livro = Tenta { Invoke-RestMethod -Method Post -Uri "$B/livros" -ContentType $J -Body '{"titulo":"Dom Casmurro","autor":"Machado de Assis"}' }

Passo 2 "cadastrar membro (circulacao)"
$membro = Tenta { Invoke-RestMethod -Method Post -Uri "$B/membros" -ContentType $J -Body (@{ nome = "Ana"; email = $email } | ConvertTo-Json -Compress) }

if (-not $livro -or -not $membro) { Write-Host "`nSem livro ou membro, nao da para continuar." -ForegroundColor Red; return }
$corpo = @{ livro_id = $livro.id; membro_id = $membro.id } | ConvertTo-Json -Compress

Passo 3 "listar livros (disponivel: true)"
$null = Tenta { Invoke-RestMethod -Uri "$B/livros" }

Passo 4 "emprestar -> 201"
$emp = Tenta { Invoke-RestMethod -Method Post -Uri "$B/emprestimos" -ContentType $J -Body $corpo }

Passo 5 "listar livros (disponivel: false)"
$null = Tenta { Invoke-RestMethod -Uri "$B/livros" }

Passo 6 "emprestar de novo -> 409"
$null = Tenta { Invoke-RestMethod -Method Post -Uri "$B/emprestimos" -ContentType $J -Body $corpo }

Passo 7 "devolver -> data_devolucao preenchida"
$null = Tenta { Invoke-RestMethod -Method Post -Uri "$B/emprestimos/$($emp.id)/devolucao" -ContentType $J -Body '{}' }

Passo 8 "devolver de novo -> 409"
$null = Tenta { Invoke-RestMethod -Method Post -Uri "$B/emprestimos/$($emp.id)/devolucao" -ContentType $J -Body '{}' }

Passo 9 "livro inexistente -> 404"
$null = Tenta { Invoke-RestMethod -Method Post -Uri "$B/emprestimos" -ContentType $J -Body (@{ livro_id = 999999; membro_id = $membro.id } | ConvertTo-Json -Compress) }
