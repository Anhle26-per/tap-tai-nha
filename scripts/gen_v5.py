import datetime as dt, json
src=open('gen_md4.py').read().split("def day(d,sess):")[0]
exec(src)
D=dt.date
def T(g1,g2,g3): return {'GĐ1':g1,'GĐ2':g2,'GĐ3':g3}
# slot: (one_name, one_side, full_name, full_side, T, rest, hint)
S={
'Đẩy':[('Hít đất',False,'Hít đất',False,T((3,None,None),(4,None,None),(4,None,None)),'60s','chống gối nếu chưa được 8 cái'),
 ('Floor press 1 tay',True,'Floor press 2 quả',False,T((3,10,12),(4,10,12),(4,8,12)),'90s','8–9 kg'),
 ('Đẩy vai 1 tay',True,'Đẩy vai đứng 2 quả',False,T((3,10,10),(3,10,12),(4,8,10)),'90s','5,5–6,5 kg'),
 ('Nâng vai ngang 1 tay (superset)',True,'Nâng vai ngang 2 quả (superset)',False,T((3,12,15),(3,12,15),(4,12,15)),'làm liền bài dưới','2,5–3 kg'),
 ('Duỗi tay sau qua đầu (superset)',False,'Duỗi tay sau qua đầu (superset)',False,T((3,10,12),(3,12,15),(4,10,12)),'60s','6,5–7 kg'),
 ('Hít đất kim cương',False,'Hít đất kim cương',False,T((2,None,None),(3,None,None),(3,None,None)),'60s','chống gối được')],
'Chân':[('Goblet squat',False,'Goblet squat',False,T((3,10,12),(3,12,15),(3,12,15)),'90s','9,5–10,5 kg'),
 ('RDL ôm 1 quả',False,'RDL tạ đòn',False,T((3,10,12),(3,12,15),(3,12,15)),'90s','10,5–11,5 kg'),
 ('Bulgarian split squat (ôm tạ)',True,'Bulgarian split squat 2 quả',True,T((2,10,10),(3,10,10),(3,10,12)),'90s','ôm 5–6,5 kg'),
 ('Hip thrust tạ đơn',False,'Hip thrust tạ đòn',False,T((2,12,15),(3,12,15),(3,15,15)),'60s','12–14,5 kg'),
 ('Nhón bắp chân 1 chân',True,'Nhón bắp chân 1 chân',True,T((2,12,15),(2,15,15),(3,15,15)),'45s','8 kg')],
'Kéo':[('Chèo tạ 1 tay',True,'Chèo tạ đòn cúi người',False,T((4,10,12),(4,10,12),(4,8,12)),'90s','10,5–11,5 kg'),
 ('Pullover nằm sàn',False,'Pullover nằm sàn',False,T((3,12,12),(3,12,15),(4,12,15)),'60s','7–8 kg'),
 ('Bay vai sau 1 tay',True,'Bay vai sau 2 quả',False,T((3,12,15),(3,15,15),(4,15,15)),'45–60s','2,5 kg'),
 ('Nằm sấp chữ Y–T',False,'Nằm sấp chữ Y–T',False,T((2,10,10),(3,10,10),(3,12,12)),'45s','không tạ'),
 ('Cuốn tay 1 tay (superset)',True,'Cuốn tạ đòn (superset)',False,T((3,10,12),(4,10,12),(4,10,12)),'làm liền bài dưới','5,5–6,5 kg'),
 ('Cuốn búa 1 tay (superset)',True,'Cuốn búa 2 quả (superset)',False,T((3,10,12),(3,10,12),(4,10,12)),'60s','6,5–7 kg')],
'Tay':[('Đẩy vai Arnold 1 tay',True,'Đẩy vai Arnold 2 quả',False,T((3,10,10),(3,10,12),(4,10,12)),'90s','5–5,5 kg'),
 ('Nâng tạ trước mặt',False,'Nâng tạ trước mặt',False,T((3,12,12),(3,12,15),(3,12,15)),'60s','4–5 kg'),
 ('Cuốn tay tập trung (superset)',True,'Cuốn tạ đòn (superset)',False,T((3,10,12),(3,10,12),(4,10,12)),'làm liền bài dưới','5–5,5 kg'),
 ('Kickback tay sau (superset)',True,'Kickback 2 quả (superset)',False,T((3,12,12),(3,12,15),(4,12,15)),'60s','2,5–3 kg'),
 ('Chống đẩy ghế',False,'Chống đẩy ghế',False,T((3,None,None),(3,None,None),(4,None,None)),'60s','co gối cho dễ'),
 ('Cuốn búa 1 tay',True,'Cuốn búa 2 quả',False,T((3,10,12),(3,12,12),(3,12,15)),'60s','6,5–7 kg')],
}
CUE.update({
'Hít đất kim cương':'Hai tay đặt sát nhau dưới ngực, ngón cái và ngón trỏ chạm thành hình thoi. Hạ ngực xuống gần tay, khuỷu ép sát sườn, rồi đẩy lên. Khó quá thì chống gối.',
'Nâng vai ngang 1 tay (superset)':'Đứng, tay kia vịn ghế. Khuỷu hơi cong, nâng tạ sang ngang đến ngang vai rồi hạ chậm. Không nhún vai, không lấy đà. Hết 1 bên rồi đổi.',
'Duỗi tay sau qua đầu (superset)':'Hai tay ôm 1 đầu tạ giơ qua đầu, hạ ra sau gáy rồi duỗi thẳng lại; khuỷu luôn chỉ lên trần. Vặn chốt thật chặt trước bài này.',
'RDL ôm 1 quả':'Hai tay cùng nắm tay đòn của 1 quả tạ, tạ trước đùi, gối hơi chùng. Đẩy mông ra sau, tạ trượt sát đùi xuống giữa ống chân, lưng luôn thẳng, rồi đẩy hông đứng lên.',
'Cuốn tay 1 tay (superset)':'Đứng, khuỷu sát sườn, lòng bàn tay ngửa. Cuốn tạ lên vai, siết 1 giây, hạ chậm hết cỡ. Hết 1 bên rồi đổi.',
'Cuốn búa 1 tay (superset)':'Như cuốn tay nhưng lòng bàn tay hướng vào thân (cầm như cầm búa). Khuỷu không đưa ra trước.',
'Cuốn búa 1 tay':'Như cuốn tay nhưng lòng bàn tay hướng vào thân (cầm như cầm búa). Khuỷu không đưa ra trước.',
'Đẩy vai Arnold 1 tay':'Ngồi ghế, lưng thẳng. Tạ trước mặt, lòng bàn tay hướng về mình; vừa đẩy lên vừa xoay cổ tay để đến đỉnh lòng bàn tay hướng trước. Hết 1 bên rồi đổi.',
'Nâng tạ trước mặt':'Đứng, hai tay ôm hai đầu 1 quả tạ trước đùi, tay gần thẳng. Nâng lên ngang tầm mắt, hạ chậm, không ngả người lấy đà.',
'Cuốn tay tập trung (superset)':'Ngồi ghế, khuỷu tì vào mặt trong đùi. Cuốn tạ lên vai, siết tay trước 1 giây, hạ chậm đến khi tay gần thẳng.',
'Kickback tay sau (superset)':'Một tay và một gối tì ghế như chèo tạ, bắp tay áp sát sườn, song song sàn. Duỗi thẳng cẳng tay ra sau, giữ 1 giây; chỉ cẳng tay di chuyển.',
'Chống đẩy ghế':'Ngồi mép ghế chắc chắn, hai tay chống mép ghế cạnh hông, trượt mông ra trước. Gập khuỷu hạ người đến khi bắp tay song song sàn rồi đẩy lên. Co gối cho dễ, duỗi thẳng chân cho khó.',
'Bay vai sau 1 tay':'Cúi người gần song song sàn, tay kia tì ghế. Khuỷu hơi cong, mở tay sang ngang như đôi cánh đến ngang vai, hạ chậm.',
'Nằm sấp chữ Y–T':'Nằm sấp, trán gần sàn. Nâng hai tay thẳng thành chữ Y, giữ 2 giây, hạ; rồi dang ngang thành chữ T, giữ 2 giây. Mỗi Y + T là 1 lần.',
})
assert all(s[0] in CUE for v in S.values() for s in v), [s[0] for v in S.values() for s in v if s[0] not in CUE]
LABEL={'Đẩy':'Ngực + vai + tay sau (đẩy) + bụng','Chân':'Chân (vừa phải) + bụng','Kéo':'Lưng + tay trước (kéo)','Cardio':'Cardio + bụng + giãn cơ','Tay':'Vai + tay + bụng','Toàn thân':'Toàn thân circuit (thiên thân trên) + bụng','Nghỉ':'Nghỉ · đi bộ nhẹ'}
TM={0:'Đẩy',1:'Chân',2:'Kéo',3:'Cardio',4:'Tay',5:'Toàn thân',6:'Nghỉ'}
SP={D(2027,2,4):'Tay',D(2027,2,5):'Nghỉ',D(2027,2,6):'Nghỉ'}
ABSDAY={'Đẩy','Chân','Cardio','Tay','Toàn thân'}
photo={D(2026,12,21),D(2027,1,4),D(2027,1,18),D(2027,2,1),D(2027,2,5)}
CIRC1=[('Hít đất',10,''),('Chèo tạ 1 tay',8,'/bên'),('Goblet squat',10,''),('Đẩy vai 1 tay',8,'/bên'),('Swing tạ đơn',15,''),('Leo núi',30,' giây')]
CIRCF=[('Hít đất',10,''),('Renegade row',6,'/bên'),('Goblet squat',10,''),('Thruster 2 quả',10,''),('Swing tạ đơn',15,''),('Leo núi',30,' giây')]
CIRC_CUE='Hít đất: người thẳng, ngực gần sàn · Chèo tạ 1 tay: tay kia tì ghế, kéo tạ về hông · Goblet squat: ôm tạ sát ngực, ngồi sâu · Đẩy vai 1 tay: tạ ngang vai, đẩy thẳng lên · Swing: hai tay cầm 1 đầu tạ, bật hông cho tạ bay lên ngang ngực · Leo núi: tư thế hít đất, kéo nhanh gối về ngực luân phiên.'
def sess_of(d): return SP.get(d,TM[d.weekday()])
def tgt(sets,lo,hi,side,pp):
    if lo is None: return f'{sets} hiệp, chừa {"2" if pp=="GĐ1" else "1–2" if pp=="GĐ2" else "1"} lần'
    sd='/bên' if side else ''
    return f'{sets}×{lo}{sd}' if lo==hi else f'{sets}×{lo}–{hi}{sd}'
def slots(d,s):
    p=phase(d); pp='GĐ3' if p=='Tuần Tết' else p; out=[]
    for one,so,full,sf,t,rest,hint in S[s]:
        sets,lo,hi=t[pp]
        if p=='Tuần Tết': sets-=1
        out.append(dict(one=one,full=full,t1=tgt(sets,lo,hi,so,pp),tf=tgt(sets,lo,hi,sf,pp),sets=sets,hi=hi,rest=rest,hint=hint))
    return out
def rounds(p): return {'GĐ1':3,'GĐ2':4,'GĐ3':5,'Tuần Tết':3}[p]
def day_md(d):
    s=sess_of(d); p=phase(d); wk=week(d); out=[]
    lab=LABEL[s]
    if d==D(2027,1,1): lab+=' · nghỉ lễ thì dời sang CN 3/1'
    if p=='Tuần Tết' and s!='Nghỉ': lab+=' · bớt 1 hiệp, giữ tạ'
    if d==D(2027,2,6): lab='Mùng 1 Tết'
    out.append(f'- [ ] **{DOW[d.weekday()]} {f(d)} · {lab}**')
    if s in S:
        full=' · '.join(x['full'].replace(' (superset)','') for x in slots(d,s))
        out.append(f'\n  Bản cần 2 quả + tạ đòn (chỉ làm hôm đủ dụng cụ, số hiệp × lần như bên dưới): {full}\n')
    if s=='Toàn thân':
        out.append(f'\n  Bản cần 2 quả + tạ đòn (chỉ làm hôm đủ dụng cụ): Hít đất 10 → Renegade row 6/bên → Goblet squat 10 → Thruster 2 quả 10 → Swing 15 → Leo núi 30 giây\n')
    if s=='Nghỉ':
        out.append(L('Nghỉ, ăn Tết có chừng mực' if d==D(2027,2,6) else 'Nghỉ · đi bộ nhẹ 30–45 phút nếu muốn'))
    elif s=='Cardio':
        out.append(L('Khởi động 5 phút',WCUE['cardio']))
        if p=='GĐ1': out.append(L('Cardio: đi bộ nhanh / chạy chậm 30–35 phút',CARD_WALK))
        else: out.append(L('Cardio circuit: 40 giây làm / 20 giây nghỉ × 5 bài × '+('4 vòng, rồi đi bộ 10 phút' if p=='GĐ2' else '5 vòng'),CARD_CIRC))
        out.append(L('Bụng '+ABS[p],ACUE[p])); out.append(L('Giãn cơ 10 phút',CCUE))
    elif s=='Toàn thân':
        r=rounds(p); rest={3:'2 phút',4:'90 giây',5:'60 giây'}[r]
        out.append(L('Khởi động 10 phút',WCUE['leg']))
        items=' → '.join(f'{a} {b}{c}' for a,b,c in CIRC1)
        out.append(L(f'Circuit {r} vòng, nghỉ {rest} sau mỗi vòng: {items}',CIRC_CUE))
        out.append(L('Bụng '+ABS[p],ACUE[p])); out.append(L('Giãn cơ 5 phút',CCUE))
    else:
        out.append(L('Khởi động 10 phút',WCUE['leg'] if s=='Chân' else WCUE['up']))
        for x in slots(d,s):
            line=f"{x['one']} — {x['t1']} · "+(x['rest'] if x['rest'].startswith('làm liền') else f"nghỉ {x['rest']}")
            if wk==2: line+=f" · {x['hint']}"
            out.append(L(line,CUE[x['one']]))
        if s in ABSDAY: out.append(L('Bụng '+ABS[p],ACUE[p]))
        out.append(L('Giãn cơ 5 phút',CCUE))
    if d.weekday()==0: out.append(L('Cân + đo vòng bụng, ghi vào Excel'))
    if d in photo: out.append(L('Chụp ảnh 3 góc'+(' (ảnh "after")' if d==D(2027,2,5) else '')))
    out += [L(h) for h in HAB]
    return out
weeks={}
d=D(2026,12,14)
while d<=D(2027,2,6):
    weeks.setdefault(week(d),[]).extend(day_md(d)); d+=dt.timedelta(1)
for k,v in weeks.items(): open(f'v5_w{k}.md','w').write('\n'.join(v))
print({k:len('\n'.join(v)) for k,v in weeks.items()})
