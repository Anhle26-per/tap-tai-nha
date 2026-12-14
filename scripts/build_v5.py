import re
src=open('build_1qua.py').read()
exec(src.split("# ---------- Hướng dẫn ----------")[0])
g={}; exec(open('gen_v5.py').read().split("weeks={}")[0],g)
S=g['S']; sess_of=g['sess_of']; slots=g['slots']; rounds=g['rounds']; CIRC1=g['CIRC1']; CIRCF=g['CIRCF']; LABEL=g['LABEL']
LT="'Lịch tổng'"; FULL='Đủ dụng cụ'; ONE='1 quả tạ'
q=lambda v: '""' if v in (None,'') else (str(v) if isinstance(v,(int,float)) else '"'+str(v).replace('"','""')+'"')
def IFM(mcell,a,b):
    if a==b: return a
    return f'=IF({mcell}="{FULL}",{q(a)},{q(b)})'
ABSDAY={'Đẩy','Chân','Tay'}
def rows_for(d,s):
    p=phase(d); out=[]
    if s=='Cardio':
        out.append(('other',('Cardio',CARDIO.get(p,CARDIO['GĐ3']),None,None,''),None))
        out.append(('other',('Bụng',ABS[p],None,None,''),None)); return out
    if s=='Toàn thân':
        r=rounds(p)
        for (fe,fr,fs),(oe,orr,os_) in zip(CIRCF,CIRC1):
            kind='other' if fe=='Leo núi' else 'lift'
            F_=(fe+' (circuit)',f'{r} vòng × {fr}{fs} (mỗi vòng = 1 hiệp)',r,fr if kind=='lift' else None,'')
            O_=(oe+' (circuit)',f'{r} vòng × {orr}{os_} (mỗi vòng = 1 hiệp)',r,orr if kind=='lift' else None,'')
            out.append((kind,F_,O_))
        out.append(('other',('Bụng',ABS[p],None,None,''),None)); return out
    for x in slots(d,s):
        hintF = x['hint'] if x['full']==x['one'] else ''
        out.append(('lift',(x['full'],x['tf'],x['sets'],x['hi'],hintF),(x['one'],x['t1'],x['sets'],x['hi'],x['hint'])))
    if s in ABSDAY: out.append(('other',('Bụng',ABS[p],None,None,''),None))
    return out
def daytext(d,s,mode):
    if s=='Nghỉ': return 'Mùng 1 Tết · nghỉ' if d==D(2027,2,6) else 'Nghỉ · đi bộ nhẹ'
    parts=[]
    for kind,F_,O_ in rows_for(d,s):
        t=F_ if (mode=='F' or O_ is None) else O_
        nm=t[0].replace(' (superset)','').replace(' (circuit)','')
        if nm=='Cardio': parts.append(t[1])
        elif nm=='Bụng': parts.append('Bụng')
        else: parts.append(f'{nm} {t[1].split(" (")[0]}')
    return ' · '.join(parts)
days=[]; d=D(2026,12,14)
while d<=D(2027,2,6):
    days.append((d,sess_of(d))); d+=dt.timedelta(1)
def LAB(d,s):
    lab=LABEL[s]
    if d==D(2027,1,1): lab+=' · nghỉ lễ thì dời CN 3/1'
    if phase(d)=='Tuần Tết' and s!='Nghỉ': lab+=' (bớt 1 hiệp)'
    if d==D(2027,2,6): lab='Mùng 1 Tết · nghỉ'
    return lab
import unicodedata as _u
rest=_u.normalize('NFC',open('build_alt.py').read()).rsplit("# ---------- Hướng dẫn ----------",1)[1]
R=[("Theo dõi tập luyện luân phiên (7/12/2026 – 6/2/2027)","Theo dõi tập luyện từ 14/12/2026 đến Tết (6/2/2027)"),
 ("'Lịch tổng: 7/12/2026 – 6/2/2027'","'Lịch tổng: 14/12/2026 – 6/2/2027 · thiên thân trên, tay, bụng'"),
 ("""    lab=SESS_LABEL[s]
    if d==D(2027,1,1): lab+=' · nghỉ lễ thì dời CN 3/1'
    if phase(d)=='Tuần Tết' and s in ('Chân A','Thân trên A','Thân trên B'): lab=SESS_LABEL[s]+' (bớt 1 hiệp)'
    if d==D(2027,2,6): lab='Mùng 1 Tết · nghỉ'
""","    lab=LAB(d,s)\n"),
 ("lift = s in ('Chân A','Thân trên A','Chân B','Thân trên B','Toàn thân')","lift = s in S or s=='Toàn thân'"),
 ("if c==21 and wk>1: a=b=''","if c==21 and wk>2: a=b=''"),
 ("'Gợi ý tạ (2 tuần đầu)'","'Gợi ý tạ (tuần đầu)'"),
 ("'Cột \"Gợi ý tạ\" chỉ là điểm xuất phát cho 2 tuần đầu.'","'Cột \"Gợi ý tạ\" (chỉ có ở tuần 14–20/12) là điểm xuất phát; từ tuần sau cứ theo cột \"Buổi sau\".'"),
 ("ws.cell(r,5,s)","ws.cell(r,5,{'Đẩy':'Đẩy','Chân':'Chân','Kéo':'Kéo','Tay':'Vai + tay','Toàn thân':'Toàn thân','Cardio':'Cardio'}[s])"),
 ("'Theo dõi tập luyện luân phiên.xlsx'","'Theo dõi tập luyện từ 14-12.xlsx'"),
 ("('Ô màu vàng nhạt là ô bạn điền. Các ô còn lại tự tính, đừng sửa.',),",
  "('Ô màu vàng nhạt là ô bạn điền. Các ô còn lại tự tính, đừng sửa.',),('Lịch tuần: T2 Ngực + vai + tay sau · T3 Chân (vừa phải) · T4 Lưng + tay trước · T5 Cardio · T6 Vai + tay · T7 Toàn thân thiên thân trên · CN nghỉ. Bụng 5 buổi/tuần.',),"),
]
for a,b in R:
    a=_u.normalize('NFC',a); b=_u.normalize('NFC',b)
    assert rest.count(a)==1,(a,rest.count(a)); rest=rest.replace(a,b)
exec("# ---------- Hướng dẫn ----------"+rest)
