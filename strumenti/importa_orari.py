# Trasforma i PDF "calendario lezioni" di UniPa in src/data/orari.json
# Uso: estrarre il testo con  pdftotext -layout file.pdf file.txt  per ogni PDF, poi
#      python3 strumenti/importa_orari.py cartella_con_i_txt src/data/orari.json
import re, json, glob
MESI={'gen':1,'feb':2,'mar':3,'apr':4,'mag':5,'giu':6,'lug':7,'ago':8,'set':9,'ott':10,'nov':11,'dic':12}
riga_lez=re.compile(r'^(LUN|MAR|MER|GIO|VEN|SAB)\s+(.+?)\s*(\d{2}:\d{2}\s*-\s*\d{2}:\d{2})\s*$')
riga_set=re.compile(r'Settimana n\.(\d+)\s+dal\s+(\d+)\s+(\w+)\s+(\d{4})\s+al\s+(\d+)\s+(\w+)\s+(\d{4})')
riga_anno=re.compile(r'Insegnamenti di (\d)° anno')
INIZIO_AULA=re.compile(r'\s(?=(Aula |Laboratorio ))')

def parse(path):
    out=[]; sett=None; anno=None; ultimo=None
    for raw in open(path):
        l=raw.rstrip('\n'); s=l.strip()
        if not s or 'CALENDARIO DELLE LEZIONI' in s or s.startswith('CORSO') or 'not supported' in s or 'calendario stampato' in s:
            continue
        m=riga_set.search(s)
        if m:
            n,d1,m1,y1,d2,m2,y2=m.groups()
            sett=f'{y1}-{MESI[m1]:02d}-{int(d1):02d}'; continue
        m=riga_anno.search(s)
        if m: anno=int(m.group(1)); continue
        m=riga_lez.match(s)
        if m:
            g,resto,ora=m.groups()
            parti=re.split(r'\s{2,}',resto.strip())
            if len(parti)>=2: corso,aula=' '.join(parti[:-1]),parti[-1]
            else:
                p=INIZIO_AULA.split(resto.strip(),maxsplit=1)
                corso,aula=(p[0],p[-1]) if len(p)>1 else (resto.strip(),'')
            ultimo={'settimana':sett,'anno':anno,'giorno':g,'corso':corso.strip(),'aula':aula.strip(),'ora':ora}
            out.append(ultimo); continue
        if ultimo is not None and l.startswith(' '):
            parti=re.split(r'\s{2,}',s)
            indent=len(l)-len(l.lstrip())
            if len(parti)>=2:
                ultimo['corso']+=' '+' '.join(parti[:-1]); ultimo['aula']+=' '+parti[-1]
            elif indent>=60 or re.match(r'^(\(Matematica\)|\d+$|C\d - Cons|.*N\. ?34$)',s): ultimo['aula']+=' '+s
            else: ultimo['corso']+=' '+s
            continue
        raise ValueError(f'riga non riconosciuta in {path}: {s}')
    return out

PICCOLE={'e','di','del','della','delle','dei','degli','dello','ed','per','in','a','con','da','al','alla','and','of','for','the'}
MAIUSC={'i':'I','ii':'II','iii':'III','ia':'IA','c.i.':'C.I.','mod.':'Mod.'}
def bello(t):
    parole=t.lower().split(' ')
    r=[]
    for i,w in enumerate(parole):
        if w in MAIUSC: r.append(MAIUSC[w]); continue
        if i>0 and w in PICCOLE: r.append(w); continue
        if "'" in w and i>0 and w.split("'")[0] in ('d','l','dell','all','nell','un'):
            a,b=w.split("'",1); r.append(a+"'"+b[:1].upper()+b[1:]); continue
        r.append(w[:1].upper()+w[1:])
    out=' '.join(r)
    return out.replace("Probabilita'","Probabilità")

def pulisci_aula(a):
    a=re.sub(r'\s+',' ',a).strip()
    a=re.sub(r'\(Matematica\) - N\. ?34','· Ed. 34',a)
    a=a.replace(' - Cons. Agr.',' · Consorzio Agrario')
    a=a.replace('Laboratorio Informatico','Lab. Informatico').replace('Laboratorio ','Lab. ')
    return a

def scomponi(corso):
    corso=re.sub(r'\s+',' ',corso).strip()
    m=re.match(r'^(.*?)\s*\((\d+) cfu\)\s*-\s*(.+)$',corso)
    if not m: return bello(corso),None,''
    nome,cfu,doc=m.groups()
    doc=' '.join(p[:1]+p[1:].lower() if not p.endswith('.') else p for p in doc.split())
    return bello(nome),int(cfu),doc

CORSI=[
 ('informatica','Informatica','Triennale',[('2460',[1,2]),('2086',[3])]),
 ('intelligenza-artificiale','Intelligenza Artificiale','Triennale',[('2461',[1,2]),('2291',[3])]),
 ('matematica','Matematica','Triennale',[('2471',[1,2]),('2102',[3])]),
 ('matematica-magistrale','Matematica','Magistrale',[('2389',[1,2])]),
 ('computer-science-ai','Computer Science and Artificial Intelligence','Magistrale',[('2323',[1,2])]),
]
ORDINE={'LUN':0,'MAR':1,'MER':2,'GIO':3,'VEN':4,'SAB':5}
def main(cartella,uscita):
    file={}
    for f in glob.glob(cartella+'/*.txt'):
        m=re.search(r'_c_(\d{4})\.txt$',f)
        if m: file[m.group(1)]=f
    risultato=[]
    for id_,nome,tipo,fonti in CORSI:
        settimane={}
        for codice,anni in fonti:
            for x in parse(file[codice]):
                if x['anno'] not in anni: continue
                ins,cfu,doc=scomponi(x['corso'])
                settimane.setdefault(x['settimana'],[]).append({
                    'anno':x['anno'],'giorno':x['giorno'],'inizio':x['ora'][:5],'fine':x['ora'][-5:],
                    'insegnamento':ins,'cfu':cfu,'docente':doc,'aula':pulisci_aula(x['aula'])})
        lista=[]
        for dal in sorted(settimane):
            lez=sorted(settimane[dal],key=lambda l:(l['anno'],ORDINE[l['giorno']],l['inizio']))
            lista.append({'dal':dal,'lezioni':lez})
        anni=sorted({a for _,an in fonti for a in an})
        risultato.append({'id':id_,'nome':nome,'tipo':tipo,'codici':[c for c,_ in fonti],'anni':anni,'settimane':lista})
    json.dump({'aggiornato':'2026-11-26','fonte':'Calendari delle lezioni UniPa (stampati il 26/11/2026)','corsi':risultato},open(uscita,'w'),ensure_ascii=False,indent=1)
if __name__=='__main__':
    import sys; main(sys.argv[1],sys.argv[2])
