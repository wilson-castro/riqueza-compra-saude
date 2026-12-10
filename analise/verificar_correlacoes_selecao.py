"""Refaz as correlações do terceiro critério de seleção dos indicadores.

O critério diz que um indicador não pode repetir outro. Dois indicadores se repetem quando têm
correlação de 0,9 ou mais entre os países. Este script calcula essas correlações para os
candidatos que saíram por esse critério e para todos os pares dos indicadores escolhidos.

Uso, na raiz do repositório:

    python3 -I analise/verificar_correlacoes_selecao.py <pasta_do_WDI_CSV.zip_extraido>

O arquivo completo fica em https://databank.worldbank.org/data/download/WDI_CSV.zip. A pasta
precisa ter WDICSV.csv e WDICountry.csv. O Banco Mundial atualiza o arquivo algumas vezes por
ano, então os valores podem mudar um pouco de uma versão para outra.

A correlação é a de Pearson, entre países, num mesmo ano. Entram só os países com os dois valores
no ano. Os agregados, como regiões e grupos de renda, ficam de fora. Indicadores que variam em
ordens de grandeza, como o PIB, entram também em logaritmo, que é como o site os compara.
"""
import csv
import math
import sys
from pathlib import Path

ANOS = (2022, 2023)

# Indicadores em que a escala logarítmica é a usada pelo site ou faz sentido para a comparação.
LOG = {"NY.GDP.PCAP.PP.KD", "SP.POP.TOTL", "SP.DYN.IMRT.IN", "SH.DYN.MORT",
       "SH.XPD.CHEX.PC.CD", "SH.XPD.CHEX.PP.CD"}

# Candidato que saiu, indicador escolhido que ele repetiria e nome para o relatório.
CANDIDATOS = [
    ("SH.DYN.MORT", "SP.DYN.IMRT.IN", "Mortalidade até 5 anos x mortalidade infantil"),
    ("SP.DYN.CBRT.IN", "SP.DYN.TFRT.IN", "Natalidade bruta x fecundidade"),
    ("SH.XPD.CHEX.PC.CD", "NY.GDP.PCAP.PP.KD", "Gasto em saúde por pessoa (US$) x PIB per capita"),
    ("SH.XPD.CHEX.PP.CD", "NY.GDP.PCAP.PP.KD", "Gasto em saúde por pessoa (PPC) x PIB per capita"),
    ("SH.STA.BASS.ZS", "SH.H2O.BASW.ZS", "Saneamento básico x água potável"),
]

ESCOLHIDOS = ["NY.GDP.PCAP.PP.KD", "SP.DYN.LE00.IN", "SP.POP.TOTL", "SP.DYN.IMRT.IN",
              "SP.DYN.TFRT.IN", "EG.ELC.ACCS.ZS", "IT.NET.USER.ZS", "SP.URB.TOTL.IN.ZS",
              "NV.AGR.TOTL.ZS", "SH.H2O.BASW.ZS", "SP.POP.65UP.TO.ZS", "SL.TLF.CACT.FE.ZS",
              "SP.ADO.TFRT", "DIFERENCA"]

# A diferença de expectativa de vida não existe pronta no WDI. É a das mulheres menos a dos homens.
MULHERES, HOMENS = "SP.DYN.LE00.FE.IN", "SP.DYN.LE00.MA.IN"

origem = Path(sys.argv[1])
csv.field_size_limit(10**8)

with open(origem / "WDICountry.csv", encoding="utf-8-sig") as f:
    paises = {p["Country Code"] for p in csv.DictReader(f) if p["Region"]}

codigos = {c for par in CANDIDATOS for c in par[:2]} | set(ESCOLHIDOS) | {MULHERES, HOMENS}
valores = {}
with open(origem / "WDICSV.csv", encoding="utf-8-sig") as f:
    leitor = csv.reader(f)
    cabecalho = next(leitor)
    posicoes = [(cabecalho.index(str(a)), a) for a in ANOS]
    for linha in leitor:
        iso3, codigo = linha[1], linha[3]
        if iso3 in paises and codigo in codigos:
            for i, ano in posicoes:
                if linha[i]:
                    valores[(codigo, ano, iso3)] = float(linha[i])

for ano in ANOS:
    for iso3 in paises:
        m, h = valores.get((MULHERES, ano, iso3)), valores.get((HOMENS, ano, iso3))
        if m is not None and h is not None:
            valores[("DIFERENCA", ano, iso3)] = m - h


def pearson(xs, ys):
    mx, my = sum(xs) / len(xs), sum(ys) / len(ys)
    s = sum((x - mx) * (y - my) for x, y in zip(xs, ys))
    sx = sum((x - mx) ** 2 for x in xs)
    sy = sum((y - my) ** 2 for y in ys)
    return s / math.sqrt(sx * sy)


def correlacao(a, b, ano, log_a=False, log_b=False):
    """Devolve o r de Pearson e o número de países com os dois valores no ano."""
    xs, ys = [], []
    for iso3 in paises:
        x, y = valores.get((a, ano, iso3)), valores.get((b, ano, iso3))
        if x is None or y is None or (log_a and x <= 0) or (log_b and y <= 0):
            continue
        xs.append(math.log10(x) if log_a else x)
        ys.append(math.log10(y) if log_b else y)
    return (pearson(xs, ys), len(xs)) if len(xs) > 2 else (None, len(xs))


print("Candidatos que saíram pelo critério de repetição")
print("(escala comum e, quando faz sentido, com os dois em log)\n")
for a, b, nome in CANDIDATOS:
    for ano in ANOS:
        r, n = correlacao(a, b, ano)
        texto = f"  {ano}: r = {r:+.3f} (n = {n})"
        if a in LOG or b in LOG:
            rl, nl = correlacao(a, b, ano, a in LOG, b in LOG)
            texto += f"   em log: r = {rl:+.3f} (n = {nl})"
        print(f"{nome}\n{texto}")

print("\nPares dos 14 indicadores escolhidos com |r| de 0,8 ou mais")
print("(cada indicador na escala que o site usa)\n")
for ano in ANOS:
    pares = []
    for i, a in enumerate(ESCOLHIDOS):
        for b in ESCOLHIDOS[i + 1:]:
            r, n = correlacao(a, b, ano, a in LOG, b in LOG)
            if r is not None:
                pares.append((abs(r), r, n, a, b))
    pares.sort(reverse=True)
    print(f"{ano}: maior |r| entre os escolhidos = {pares[0][0]:.3f}")
    for _, r, n, a, b in pares:
        if abs(r) >= 0.8:
            print(f"  {a} x {b}: r = {r:+.3f} (n = {n})")
