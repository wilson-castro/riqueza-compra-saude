"""Confere as hipóteses do trabalho com os dados do site.

Lê dados/serie.csv, o mesmo arquivo que o site usa, e imprime as correlações, os resíduos e as
contagens citadas no documento final e nos slides. Usa só a biblioteca padrão do Python. Rode na
raiz do repositório.

    python3 -I analise/verificar_hipoteses.py
"""
import csv, math, random, statistics as st, sys
B=__import__('pathlib').Path(__file__).resolve().parent.parent.as_posix()+'/'
S={}
for r in csv.DictReader(open(B+'dados/serie.csv')):
    S[(r['iso3'],int(r['ano']))]={k:(float(v) if v not in('',None) else None) for k,v in r.items() if k not in('iso3','ano')}
P={r['iso3']:r for r in csv.DictReader(open(B+'dados/paises.csv'))}
A={}
for r in csv.DictReader(open(B+'dados/serie.csv')):
    A[(r['iso3'],int(r['ano']))]={k:(float(v) if v else None) for k,v in r.items() if k not in('iso3','pais','regiao','renda','ano')}
LOG={'pib_pc_ppp','populacao','mortalidade_infantil'}
def val(i,a,c):
    d=S.get((i,a)); v=d and d.get(c)
    if v is None: return None
    if c in LOG: return math.log10(v) if v>0 else None
    return v
def pear(x,y):
    mx,my=st.mean(x),st.mean(y)
    sxy=sum((a-mx)*(b-my) for a,b in zip(x,y)); sx=math.sqrt(sum((a-mx)**2 for a in x)); sy=math.sqrt(sum((b-my)**2 for b in y))
    return sxy/(sx*sy)
def rank(v):
    o=sorted(range(len(v)),key=lambda i:v[i]); r=[0]*len(v); i=0
    while i<len(o):
        j=i
        while j+1<len(o) and v[o[j+1]]==v[o[i]]: j+=1
        for k in range(i,j+1): r[o[k]]=(i+j)/2
        i=j+1
    return r
def spear(x,y): return pear(rank(x),rank(y))
def ci(r,n):
    z=math.atanh(r); se=1/math.sqrt(n-3); return math.tanh(z-1.96*se),math.tanh(z+1.96*se)
def pairs(c1,c2,a):
    xs,ys,ids=[],[],[]
    for i in P:
        x,y=val(i,a,c1),val(i,a,c2)
        if x is not None and y is not None: xs.append(x);ys.append(y);ids.append(i)
    return xs,ys,ids
cols=['expectativa_vida','mortalidade_infantil','acesso_eletricidade','agua_potavel','uso_internet','fecundidade','populacao_65_mais','populacao_urbana','agropecuaria_pib','diferenca_vida_genero','mulheres_trabalho','fecundidade_adolescente']
print('== correl com log10 PIB pc PPC, 2023 ==')
for c in cols:
    x,y,_=pairs('pib_pc_ppp',c,2023); r=pear(x,y); lo,hi=ci(r,len(x))
    print(f'{c:26s} n={len(x):3d} pearson={r:+.3f} IC95=[{lo:+.2f},{hi:+.2f}] spearman={spear(x,y):+.3f} R2={r*r:.2f}')
print('== r LE x logPIB por ano ==')
for a in (1990,2000,2010,2019,2021,2023,2024):
    x,y,_=pairs('pib_pc_ppp','expectativa_vida',a); print(a,len(x),round(pear(x,y),3))
# Resíduos de 2023 em relação à reta de mínimos quadrados, como no site.
x,y,ids=pairs('pib_pc_ppp','expectativa_vida',2023)
mx,my=st.mean(x),st.mean(y); b=sum((a-mx)*(c-my) for a,c in zip(x,y))/sum((a-mx)**2 for a in x)
res={i:yy-(my+b*(xx-mx)) for i,xx,yy in zip(ids,x,y)}
print('slope anos por 10x PIB',round(b,2),'n',len(ids),'acima',sum(v>0 for v in res.values()),'abaixo',sum(v<0 for v in res.values()))
print('sd res',round(st.pstdev(res.values()),2),'|res|>5',sum(abs(v)>5 for v in res.values()),'|res|>3',sum(abs(v)>3 for v in res.values()))
for i in ('NGA','SLB','BRA','ETH'): print(i,round(res[i],2))
srt=sorted(res.items(),key=lambda t:t[1]); print('piores',[(i,round(v,1)) for i,v in srt[:8]]); print('melhores',[(i,round(v,1)) for i,v in srt[-8:]])
# Resíduo médio por região.
reg={}
for i,v in res.items(): reg.setdefault(P[i]['regiao'],[]).append(v)
print('res medio por regiao',{k:round(st.mean(v),2) for k,v in reg.items()})
# Resíduo médio por terço de renda, para ver se a reta deixa curvatura.
xs_sorted=sorted(zip(x,[res[i] for i in ids]))
n=len(xs_sorted); print('res medio por tercil renda',[round(st.mean([r for _,r in xs_sorted[k*n//3:(k+1)*n//3]]),2) for k in range(3)])
# Países sem PIB em 2023 e a expectativa de vida deles.
miss=[i for i in P if val(i,2023,'pib_pc_ppp') is None]
print('sem PIB 2023',len(miss),sorted(miss))
le_m=[val(i,2023,'expectativa_vida') for i in miss if val(i,2023,'expectativa_vida') is not None]
le_p=[val(i,2023,'expectativa_vida') for i in P if i not in miss and val(i,2023,'expectativa_vida') is not None]
print('LE media sem PIB',round(st.mean(le_m),1),'com PIB',round(st.mean(le_p),1))
# Correlação ponderada pela população.
x,y,ids=pairs('pib_pc_ppp','expectativa_vida',2023); w=[S[(i,2023)]['populacao'] for i in ids]
W=sum(w); mx=sum(a*b for a,b in zip(w,x))/W; my=sum(a*b for a,b in zip(w,y))/W
rw=sum(ww*(a-mx)*(c-my) for ww,a,c in zip(w,x,y))/math.sqrt(sum(ww*(a-mx)**2 for ww,a in zip(w,x))*sum(ww*(c-my)**2 for ww,c in zip(w,y)))
print('r ponderado pop',round(rw,3))
import statistics as st, math
def quad(c,a=2023):
    x,y,_=pairs('pib_pc_ppp',c,a); n=len(x)
    # Ajuste de uma parábola pelo método dos mínimos quadrados.
    X=[[1,v,v*v] for v in x]
    XtX=[[sum(r[i]*r[j] for r in X) for j in range(3)] for i in range(3)]
    Xty=[sum(r[i]*yy for r,yy in zip(X,y)) for i in range(3)]
    # Resolve o sistema 3 por 3 por eliminação de Gauss.
    M=[row[:]+[v] for row,v in zip(XtX,Xty)]
    for i in range(3):
        p=M[i][i]
        for j in range(i,4): M[i][j]/=p
        for k in range(3):
            if k!=i:
                f=M[k][i]
                for j in range(i,4): M[k][j]-=f*M[i][j]
    b=[M[i][3] for i in range(3)]
    yh=[b[0]+b[1]*v+b[2]*v*v for v in x]; my=st.mean(y)
    r2=1-sum((a-c)**2 for a,c in zip(y,yh))/sum((a-my)**2 for a in y)
    vert=-b[1]/(2*b[2])
    return b,r2,10**vert
for c in ('mulheres_trabalho','diferenca_vida_genero','expectativa_vida','fecundidade_adolescente'):
    b,r2,v=quad(c); print(c,'b2',round(b[2],2),'R2 quad',round(r2,3),'vertice PIB',round(v))
# Mediana de cada indicador por grupo de renda.
for c in ('mulheres_trabalho','diferenca_vida_genero','fecundidade_adolescente'):
    g={}
    for i in P:
        v=val(i,2023,c)
        if v is not None: g.setdefault(P[i]['renda'],[]).append(v)
    print(c,{k:(round(st.median(v),1),len(v)) for k,v in g.items()})
# Mudança de 1990 a 2023 em cada país comparada com o crescimento do PIB.
def dchg(c,a0=1990,a1=2023):
    xs,ys=[],[]
    for i in P:
        g0,g1=val(i,a0,'pib_pc_ppp'),val(i,a1,'pib_pc_ppp'); y0,y1=val(i,a0,c),val(i,a1,c)
        if None not in (g0,g1,y0,y1): xs.append(g1-g0); ys.append(y1-y0)
    return xs,ys
for c in ('expectativa_vida','fecundidade','populacao_65_mais','diferenca_vida_genero','mulheres_trabalho','fecundidade_adolescente','populacao_urbana','agropecuaria_pib'):
    x,y=dchg(c); print('delta',c,len(x),'r(dlogPIB,dY)',round(pear(x,y),3),'frac Y sobe',round(sum(v>0 for v in y)/len(y),2),'media dY',round(st.mean(y),2))
# Nos países em que o PIB cresceu, conta quantos mudaram na direção esperada.
for c,sign in (('fecundidade',-1),('populacao_65_mais',1),('populacao_urbana',1),('agropecuaria_pib',-1),('uso_internet',1)):
    ok=tot=0
    for i in P:
        g0,g1=val(i,1990,'pib_pc_ppp'),val(i,2023,'pib_pc_ppp')
        a0 = 1990 if c!='uso_internet' else 1995
        y0,y1=val(i,a0,c),val(i,2023,c)
        if None in (g0,g1,y0,y1) or g1<=g0: continue
        tot+=1; ok+= (y1-y0)*sign>0
    print('renda cresceu e',c,'na direcao esperada',ok,'/',tot)
# Países com as quatro mudanças ao mesmo tempo.
ok=tot=0
for i in P:
    vals=[val(i,a,c) for c in ('fecundidade','populacao_65_mais','populacao_urbana','agropecuaria_pib') for a in (1990,2023)]
    g0,g1=val(i,1990,'pib_pc_ppp'),val(i,2023,'pib_pc_ppp')
    if None in vals+[g0,g1] or g1<=g0: continue
    tot+=1; f0,f1,o0,o1,u0,u1,ag0,ag1=vals
    ok+= f1<f0 and o1>o0 and u1>u0 and ag1<ag0
print('todas 4 na direcao',ok,'/',tot)
# Velocidade da queda da fecundidade conforme o nível de 1990, só para quem tinha 3 filhos ou mais.
x,y=[],[]
for i in P:
    f0,f1=val(i,1990,'fecundidade'),val(i,2023,'fecundidade')
    if f0 and f1 and f0>=3: x.append(f0); y.append((f0-f1)/33)
print('fert1990>=3 n',len(x),'r(nivel1990, queda anual)',round(pear(x,y),3))
# Ordem das mudanças. Compara o ano em que a fecundidade ficou em 2,5 ou menos com o ano em que
# os idosos chegaram a 10% da população.
seq_ok=seq_tot=0
for i in P:
    yf=next((a for a in range(1990,2025) if (val(i,a,'fecundidade') or 99)<=2.5),None)
    yo=next((a for a in range(1990,2025) if (val(i,a,'populacao_65_mais') or 0)>=10),None)
    f90=val(i,1990,'fecundidade'); o90=val(i,1990,'populacao_65_mais')
    if yf and yo and f90 and f90>2.5 and o90 and o90<10:
        seq_tot+=1; seq_ok+= yf<=yo
print('cruzaram fecund<=2.5 e 65+>=10 dentro do periodo',seq_tot,'fecund antes',seq_ok)
# Queda entre 2019 e 2021 e recuperação até 2023.
fell=rec=tot=0; rec2024=0
for i in P:
    a,b2,c3,d4=val(i,2019,'expectativa_vida'),val(i,2021,'expectativa_vida'),val(i,2023,'expectativa_vida'),val(i,2024,'expectativa_vida')
    if None in (a,b2,c3): continue
    tot+=1; fell+= b2<a; rec+= c3>=a
print('COVID n',tot,'caiu 19-21',fell,'recuperou 2023',rec)
for k in ('WLD','SSF','UMC'):
    print(k,{a:round(A[(k,a)]['expectativa_vida'],2) for a in (1990,2019,2021,2024)})
print('UMC teen fert agregado 2023',round(A[('UMC',2023)]['fecundidade_adolescente'],1))
um=[val(i,2023,'fecundidade_adolescente') for i in P if P[i]['renda']=='UMC' and val(i,2023,'fecundidade_adolescente') is not None]
print('UMC mediana paises',round(st.median(um),1),'n',len(um),'BRA',val('BRA',2023,'fecundidade_adolescente'),'posicao BRA entre UMC',sorted(um,reverse=True).index(val('BRA',2023,'fecundidade_adolescente'))+1)
lc=[val(i,2023,'fecundidade_adolescente') for i in P if P[i]['regiao']=='LCN' and val(i,2023,'fecundidade_adolescente') is not None]
print('LCN mediana',round(st.median(lc),1),'n',len(lc))
print('CHN teen', val('CHN',2023,'fecundidade_adolescente'))
x,y=[],[]
for i in P:
    f0,f1=val(i,1990,'fecundidade'),val(i,2023,'fecundidade')
    if f0 and f1 and f0>=3: x.append(f0); y.append(math.log(f1/f0)/33)
print('relativa: r(nivel1990, var log anual)',round(pear(x,y),3),'n',len(x))
for k in ('SSF',):
    print('SSF 2023',A[(k,2023)]['expectativa_vida'],'2024',A[(k,2024)]['expectativa_vida'])
# Correlação parcial da fecundidade adolescente com o PIB, descontada a fecundidade total.
xs,ys,zs=[],[],[]
for i in P:
    g,t,f=val(i,2023,'pib_pc_ppp'),val(i,2023,'fecundidade_adolescente'),val(i,2023,'fecundidade')
    if None not in (g,t,f): xs.append(g);ys.append(t);zs.append(f)
rgt,rgf,rtf=pear(xs,ys),pear(xs,zs),pear(ys,zs)
print('r teen-total',round(rtf,3),'parcial teen~pib | fecund',round((rgt-rtf*rgf)/math.sqrt((1-rtf**2)*(1-rgf**2)),3))
