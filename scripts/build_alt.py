src=open('build_1qua.py').read()
exec(src.split("# ---------- Hướng dẫn ----------")[0])
g={}; exec(open('build_xlsx_v1.py').read().split("wb=Workbook()")[0],g)
SESS_F=g['SESS']
CIRC_F=[('Thruster tạ đơn',10,'','2×4–5 kg'),('Renegade row',6,'/bên','2×4–5 kg'),('Lunge bước tới',8,'/bên','Tay không hoặc 2×4 kg'),('Hít đất',10,'',''),('Swing tạ đơn',15,'','1 quả 8–10 kg'),('Leo núi',30,' giây','')]
LT="'Lịch tổng'"; FULL='Đủ dụng cụ'; ONE='1 quả tạ'
q=lambda v: '""' if v in (None,'') else (str(v) if isinstance(v,(int,float)) else '"'+str(v).replace('"','""')+'"')
def IFM(mcell,a,b):
    if a==b: return a if isinstance(a,(int,float)) or a is None else a
    return f'=IF({mcell}="{FULL}",{q(a)},{q(b)})'
def target(sets,lo,hi,side,p,pp):
    if lo is None: return f'{sets} hiệp, chừa {"2" if pp=="GĐ1" else "1–2" if pp=="GĐ2" else "1"} lần'
    return f'{sets}×{lo}{side}' if lo==hi else f'{sets}×{lo}–{hi}{side}'
def rows_for(d,s):
    """list of (kind, full_tuple, one_tuple); tuple=(name,target,sets,hi,hint)"""
    p=phase(d); pp='GĐ3' if p=='Tuần Tết' else p; out=[]
    if s=='Cardio':
        out.append(('other',('Cardio',CARDIO.get(p,CARDIO['GĐ3']),None,None,''),None))
        out.append(('other',('Bụng',ABS[p],None,None,''),None)); return out
    if s=='Toàn thân':
        rounds={'GĐ1':3,'GĐ2':4,'GĐ3':5,'Tuần Tết':3}[p]
        for (fe,fr,fs,fh),(oe,orr,os_,oh) in zip(CIRC_F,CIRCUIT):
            if fe=='Renegade row' and p=='GĐ1': fe,fr,fs='Chèo 2 tay cúi người',10,''
            kind='other' if fe=='Leo núi' else 'lift'
            F_=(fe+' (circuit)',f'{rounds} vòng × {fr}{fs} (mỗi vòng = 1 hiệp)',rounds,fr if kind=='lift' else None,fh)
            O_=(oe+' (circuit)',f'{rounds} vòng × {orr}{os_} (mỗi vòng = 1 hiệp)',rounds,orr if kind=='lift' else None,oh)
            out.append((kind,F_,O_))
        out.append(('other',('Bụng',ABS[p],None,None,''),None)); return out
    for (fe,ft,fh),(oe,ot,oh) in zip(SESS_F[s],SESS[s]):
        tup=[]
        for ex,t,h in ((fe,ft,fh),(oe,ot,oh)):
            sets,lo,hi=t[pp]
            if p=='Tuần Tết': sets-=1
            tup.append((ex,target(sets,lo,hi,'/bên' if t['side'] else '',p,pp),sets,hi,h))
        out.append(('lift',tup[0],tup[1]))
    if s.startswith('Chân'): out.append(('other',('Bụng',ABS[p],None,None,''),None))
    return out
def daytext(d,s,mode):
    if s=='Nghỉ': return 'Mùng 1 Tết · nghỉ' if d==D(2027,2,6) else 'Nghỉ · đi bộ nhẹ'
    parts=[]
    for kind,F_,O_ in rows_for(d,s):
        t=F_ if (mode=='F' or O_ is None) else O_
        nm=t[0].replace(' (superset)','').replace(' (circuit)','')
        if nm in ('Cardio',): parts.append(t[1])
        elif nm=='Bụng': parts.append('Bụng')
        else: parts.append(f'{nm} {t[1].split(" (")[0]}')
    return ' · '.join(parts)

# ---------- Hướng dẫn ----------
ws=wb.active; ws.title='Hướng dẫn'
title(ws,'Theo dõi tập luyện luân phiên (7/12/2026 – 6/2/2027)','Mỗi ngày chọn dụng cụ: "Đủ dụng cụ" (2 quả + tạ đòn) hoặc "1 quả tạ" (1 tay đòn + 8 bánh, tối đa 14,5 kg). Bài tập tự đổi theo.')
lines=[('Ô màu vàng nhạt là ô bạn điền. Các ô còn lại tự tính, đừng sửa.',),('',),
('Sheet','Dùng để làm gì','Khi nào điền'),
('Lịch tổng','Cột "Dụng cụ hôm nay": chọn Đủ dụng cụ hoặc 1 quả tạ (mặc định 1 quả tạ). Cột "Bài tập hôm nay" và sheet Nhật ký đổi bài theo lựa chọn này. Cuối ngày tick Có/Không cho buổi tập, đạm, bước chân, giấc ngủ.','Trước khi tập và cuối ngày'),
('Nhật ký','Mỗi bài 1 dòng, tên bài và mục tiêu tự đổi theo dụng cụ của ngày đó. Điền tạ và số lần từng hiệp. Cột "Buổi sau": ngày 1 quả tạ báo luôn mức tạ kế tiếp cần lắp; ngày đủ dụng cụ báo "Tăng tạ".','Ngay sau mỗi hiệp'),
('Số đo','Cân nặng và vòng bụng mỗi sáng thứ 2. Biểu đồ tự vẽ.','Sáng thứ 2'),
('Bảng ghép tạ','Cách lắp bánh ra từng mức cân và mức kế tiếp khi tăng tạ.','Tra khi đổi tạ'),('',)]
r=4
for row in lines:
    for j,v in enumerate(row,1):
        c=ws.cell(r,j,v); c.font=F(bold=(row[0]=='Sheet')); c.alignment=left
    r+=1
for n in ['Hãy chọn dụng cụ TRƯỚC khi điền Nhật ký của ngày đó: đổi sau khi đã điền thì tên bài đổi nhưng số đã ghi vẫn giữ nguyên.',
'"Tăng độ khó" (ngày 1 quả tạ): tạ đã 14,5 kg hoặc bài tay không. Giữ tạ, xuống chậm 3–4 giây, dừng 2 giây ở điểm khó, hoặc thêm 2–3 lần mỗi hiệp.',
'Tạ ghi là tổng bánh tạ trên mỗi quả (hoặc trên tạ đòn), chưa tính tay đòn. Bài "/bên": điền số lần 1 bên. Bài tay không: để trống cột Tạ.',
'Hai bản tập cùng nhóm cơ và cùng số hiệp nên đổi qua lại bất cứ ngày nào cũng được. Tạ bản 1 quả (tập 1 tay) thường nhẹ hơn bản 2 tay.',
'Cột "Gợi ý tạ" chỉ là điểm xuất phát cho 2 tuần đầu.']:
    ws.cell(r,1,n).font=F(size=10); r+=1
for col,w in zip('ABC',[22,90,24]): ws.column_dimensions[col].width=w

# ---------- Lịch tổng ----------
ws=wb.create_sheet('Lịch tổng')
title(ws,'Lịch tổng: 7/12/2026 – 6/2/2027','Chọn "Dụng cụ hôm nay" trước khi tập. Cuối ngày chọn Có/Không ở 4 cột vàng. Dòng hôm nay tự tô đậm.')
cols=['Ngày','Thứ','Tuần','Giai đoạn','Buổi','Dụng cụ hôm nay','Bài tập hôm nay','Tập xong','Đủ đạm','8.000 bước','Ngủ 7 tiếng','Điểm ngày (0–4)','Ghi chú']
header(ws,4,cols,[11,9,6,10,26,14,70,9,9,10,10,10,26])
r0=5
for i,(d,s) in enumerate(days):
    r=r0+i
    ws.cell(r,1,d).number_format='dd/mm/yyyy'
    ws.cell(r,2,f'=CHOOSE(WEEKDAY(A{r},2),"Thứ 2","Thứ 3","Thứ 4","Thứ 5","Thứ 6","Thứ 7","Chủ nhật")')
    ws.cell(r,3,week(d)); ws.cell(r,4,phase(d))
    lab=SESS_LABEL[s]
    if d==D(2027,1,1): lab+=' · nghỉ lễ thì dời CN 3/1'
    if phase(d)=='Tuần Tết' and s in ('Chân A','Thân trên A','Thân trên B'): lab=SESS_LABEL[s]+' (bớt 1 hiệp)'
    if d==D(2027,2,6): lab='Mùng 1 Tết · nghỉ'
    ws.cell(r,5,lab)
    lift = s in ('Chân A','Thân trên A','Chân B','Thân trên B','Toàn thân')
    if lift:
        ws.cell(r,6,ONE)
        ws.cell(r,7,f'=IF(F{r}="{FULL}",{q(daytext(d,s,"F"))},{q(daytext(d,s,"O"))})')
    else:
        ws.cell(r,6,'—'); ws.cell(r,7,daytext(d,s,'O'))
    ws.cell(r,12,f'=IF(COUNTA(H{r}:K{r})=0,"",COUNTIF(H{r}:K{r},"Có"))')
    for c in range(1,14):
        x=ws.cell(r,c); x.font=F(); x.border=BOX; x.alignment=left if c in (5,7,13) else center
        if c in (8,9,10,11,13) or (c==6 and lift): x.fill=INPUT
    if s=='Nghỉ':
        for c in (1,2,3,4,5,6,7): ws.cell(r,c).font=F(color='6B7280')
rN=r0+len(days)-1
mdv=DataValidation(type='list', formula1=f'"{ONE},{FULL}"', allow_blank=True); ws.add_data_validation(mdv); mdv.add(f'F{r0}:F{rN}')
ws.conditional_formatting.add(f'F{r0}:F{rN}', CellIsRule(operator='equal', formula=[f'"{FULL}"'], fill=PatternFill('solid',fgColor='DBEAFE'), font=Font(name='Arial',bold=True,color='1E40AF')))
dv=yesno(); ws.add_data_validation(dv); dv.add(f'H{r0}:K{rN}'); yn_format(ws,f'H{r0}:K{rN}')
ws.conditional_formatting.add(f'A{r0}:M{rN}', FormulaRule(formula=[f'$A{r0}=TODAY()'], font=Font(name='Arial',bold=True), border=Border(top=Side(style='medium',color='2563EB'),bottom=Side(style='medium',color='2563EB'))))
ws.freeze_panes='A5'; ws.auto_filter.ref=f'A4:M{rN}'
ws['O4']='Tổng kết'; ws['O4'].font=F(bold=True,color='FFFFFF'); ws['O4'].fill=HEAD; ws['P4'].fill=HEAD
summ=[('Buổi tập theo lịch',f'=COUNTA(E{r0}:E{rN})-COUNTIF(E{r0}:E{rN},"Nghỉ*")-COUNTIF(E{r0}:E{rN},"Mùng 1*")','0'),
('Buổi đã tập xong',f'=COUNTIFS(H{r0}:H{rN},"Có",E{r0}:E{rN},"<>Nghỉ*")','0'),
('Tỷ lệ buổi tập',f'=IF(P5=0,"",P6/P5)','0%'),
('Buổi tập bản đủ dụng cụ',f'=COUNTIFS(F{r0}:F{rN},"{FULL}",H{r0}:H{rN},"Có")','0'),
('Buổi tập bản 1 quả tạ',f'=COUNTIFS(F{r0}:F{rN},"{ONE}",H{r0}:H{rN},"Có")','0'),
('Ngày đủ đạm',f'=COUNTIF(I{r0}:I{rN},"Có")','0'),
('Ngày đủ 8.000 bước',f'=COUNTIF(J{r0}:J{rN},"Có")','0'),
('Ngày ngủ đủ 7 tiếng',f'=COUNTIF(K{r0}:K{rN},"Có")','0'),
('Ngày đạt 4/4',f'=COUNTIF(L{r0}:L{rN},4)','0'),
('Số ngày còn đến Tết',f'=MAX(0,DATE(2027,2,6)-TODAY())','0')]
for i,(k,f_,nf) in enumerate(summ):
    a=ws.cell(5+i,15,k); a.font=F(); a.border=BOX
    b=ws.cell(5+i,16,f_); b.font=F(bold=True); b.number_format=nf; b.border=BOX; b.alignment=center
ws.column_dimensions['N'].width=3; ws.column_dimensions['O'].width=28; ws.column_dimensions['P'].width=10
LTr=(r0,rN)

# ---------- Nhật ký ----------
ws=wb.create_sheet('Nhật ký')
title(ws,'Nhật ký tập: bài tự đổi theo dụng cụ của ngày','Chọn dụng cụ ở sheet Lịch tổng trước. Điền ô vàng. "Buổi sau" báo khi nào tăng tạ.')
cols=['Ngày','Thứ','Tuần','Giai đoạn','Buổi','Dụng cụ','Bài','Mục tiêu','Số hiệp MT','Lần tối đa MT','Tạ (kg)','Hiệp 1','Hiệp 2','Hiệp 3','Hiệp 4','Hiệp 5','Tổng lần','Khối lượng (kg)','Buổi sau','Xong','Gợi ý tạ (2 tuần đầu)','Ghi chú']
header(ws,4,cols,[11,9,6,10,12,13,30,36,8,9,9,7,7,7,7,7,8,10,13,8,24,24])
LST="'Bảng ghép tạ'!$A$5:$A$19"
r=5; band=False
for d,s in days:
    if s=='Nghỉ': continue
    band=not band; wk=week(d)
    for kind,F_,O_ in rows_for(d,s):
        ws.cell(r,1,d).number_format='dd/mm/yyyy'
        ws.cell(r,2,f'=CHOOSE(WEEKDAY(A{r},2),"Thứ 2","Thứ 3","Thứ 4","Thứ 5","Thứ 6","Thứ 7","Chủ nhật")')
        ws.cell(r,3,wk); ws.cell(r,4,phase(d)); ws.cell(r,5,s)
        ws.cell(r,6,f'=IFERROR(INDEX({LT}!$F${LTr[0]}:$F${LTr[1]},MATCH(A{r},{LT}!$A${LTr[0]}:$A${LTr[1]},0)),"{ONE}")')
        if O_ is None:
            for c,v in zip((7,8,9,10),F_[:4]): ws.cell(r,c,v)
        else:
            for c,i in zip((7,8,9,10,21),(0,1,2,3,4)):
                a,b=F_[i],O_[i]
                if c==21 and wk>1: a=b=''
                ws.cell(r,c, IFM(f'$F{r}',a,b) if a!=b else (a if a is not None else None))
        if kind=='lift':
            ws.cell(r,17,f'=IF(COUNT(L{r}:P{r})=0,"",SUM(L{r}:P{r}))')
            ws.cell(r,18,f'=IF(OR(K{r}="",Q{r}=""),"",K{r}*Q{r})'); ws.cell(r,18).number_format='0.0'
            ws.cell(r,19,f"""=IF(OR(J{r}="",I{r}="",COUNT(L{r}:P{r})=0),"",IF(AND(COUNT(L{r}:P{r})>=I{r},COUNTIF(L{r}:P{r},">="&J{r})>=I{r}),IF(F{r}="{FULL}","Tăng tạ",IF(OR(K{r}="",K{r}=0,K{r}>=14.5),"Tăng độ khó","Lên "&INDEX({LST},MATCH(K{r},{LST},1)+1)&" kg")),"Giữ tạ"))""")
        for c in range(1,23):
            x=ws.cell(r,c); x.font=F(); x.border=BOX; x.alignment=left if c in (7,8,21,22) else center
            if band and c not in (11,12,13,14,15,16,20,22): x.fill=BAND
            if kind=='lift' and c in (11,12,13,14,15,16): x.fill=INPUT
            if c in (20,22): x.fill=INPUT
        r+=1
rN=r-1
dv=yesno(); ws.add_data_validation(dv); dv.add(f'T5:T{rN}'); yn_format(ws,f'T5:T{rN}')
ws.conditional_formatting.add(f'S5:S{rN}', FormulaRule(formula=['OR(LEFT($S5,3)="Lên",LEFT($S5,4)="Tăng")'], fill=GREEN, font=Font(name='Arial',bold=True,color='006100')))
ws.conditional_formatting.add(f'F5:F{rN}', CellIsRule(operator='equal', formula=[f'"{FULL}"'], fill=PatternFill('solid',fgColor='DBEAFE'), font=Font(name='Arial',bold=True,color='1E40AF')))
ws.conditional_formatting.add(f'A5:V{rN}', FormulaRule(formula=['$A5=TODAY()'], font=Font(name='Arial',bold=True)))
ws.freeze_panes='H5'; ws.auto_filter.ref=f'A4:V{rN}'
NK=rN

# ---------- Số đo ----------
ws=wb.create_sheet('Số đo')
title(ws,'Số đo hằng tuần','Sáng thứ 2, sau khi đi vệ sinh, trước khi ăn. Vòng bụng đo ngang rốn, thở ra bình thường.')
cols=['Ngày','Cân (kg)','Vòng bụng (cm)','Δ cân so với lần trước','Δ vòng bụng so với lần trước','Δ vòng bụng so với ban đầu','Đã chụp ảnh','Ghi chú']
header(ws,4,cols,[13,10,13,14,16,16,11,34])
mdays=[D(2026,12,7)+dt.timedelta(7*i) for i in range(9)]+[D(2027,2,5)]
for i,d in enumerate(mdays):
    r=5+i
    ws.cell(r,1,d).number_format='dd/mm/yyyy'
    if i>0:
        ws.cell(r,4,f'=IF(OR(B{r}="",B{r-1}=""),"",B{r}-B{r-1})')
        ws.cell(r,5,f'=IF(OR(C{r}="",C{r-1}=""),"",C{r}-C{r-1})')
        ws.cell(r,6,f'=IF(OR(C{r}="",$C$5=""),"",C{r}-$C$5)')
    note={0:'Mốc ban đầu (7/12)',len(mdays)-1:'Ảnh "after" trước Tết'}.get(i,'')
    if d in (D(2026,12,21),D(2027,1,4),D(2027,1,18),D(2027,2,1)): note='Ngày chụp ảnh'
    ws.cell(r,8,note)
    for c in range(1,9):
        x=ws.cell(r,c); x.font=F(); x.border=BOX; x.alignment=center if c<8 else left
        if c in (2,3,7): x.fill=INPUT
        if c in (4,5,6): x.number_format='+0.0;-0.0;0.0'
    ws.cell(r,2).number_format='0.0'; ws.cell(r,3).number_format='0.0'
mN=5+len(mdays)-1
dv=yesno(); ws.add_data_validation(dv); dv.add(f'G5:G{mN}'); yn_format(ws,f'G5:G{mN}')
ws.conditional_formatting.add(f'E6:F{mN}', CellIsRule(operator='lessThan', formula=['0'], fill=GREEN))
for col,ttl,anchor in [(3,'Vòng bụng (cm)','J4'),(2,'Cân nặng (kg)','J22')]:
    ch=LineChart(); ch.title=ttl; ch.height=7.5; ch.width=16
    ch.add_data(Reference(ws,min_col=col,min_row=4,max_row=mN),titles_from_data=True)
    ch.set_categories(Reference(ws,min_col=1,min_row=5,max_row=mN))
    ch.x_axis.number_format='dd/mm'; ch.roundedCorners=False; ch.legend=None
    ch.title.overlay=False; ch.x_axis.delete=False; ch.y_axis.delete=False
    ws.add_chart(ch,anchor)

# ---------- Bảng ghép tạ ----------
ws=wb.create_sheet('Bảng ghép tạ')
title(ws,'Bảng ghép bánh tạ (1 quả tạ đơn)','Bánh tạ: 2,5 · 2 · 1,5 · 1,25 kg, mỗi loại 2 bánh. Hai đầu luôn lắp giống nhau.')
header(ws,4,['Mỗi quả (kg)','Mỗi đầu lắp','Mức kế tiếp khi tăng tạ'],[14,30,26])
combos=[(2.5,'1,25'),(3,'1,5'),(4,'2'),(5,'2,5'),(5.5,'1,25 + 1,5'),(6.5,'1,25 + 2'),(7,'1,5 + 2'),(7.5,'1,25 + 2,5'),(8,'1,5 + 2,5'),(9,'2 + 2,5'),(9.5,'1,25 + 1,5 + 2'),(10.5,'1,25 + 1,5 + 2,5'),(11.5,'1,25 + 2 + 2,5'),(12,'1,5 + 2 + 2,5'),(14.5,'Cả 4 loại')]
for i,(k,v) in enumerate(combos):
    a=ws.cell(5+i,1,k); a.number_format='0.0#'; b=ws.cell(5+i,2,v)
    c=ws.cell(5+i,3, f'=A{6+i}' if i<len(combos)-1 else 'Đã tối đa · tăng độ khó'); c.number_format='0.0#'
    for x in (a,b,c): x.font=F(); x.border=BOX; x.alignment=center
ws.cell(21,1,'Bộ tạ hiện còn 1 tay đòn + 8 bánh (2,5 / 2 / 1,5 / 1,25 kg, mỗi loại 2 bánh): mỗi đầu lắp tối đa 1 bánh mỗi loại, nặng nhất 14,5 kg.').font=F(size=10)
ws.cell(22,1,'Mức tạ là tổng bánh tạ, chưa tính tay đòn. Ngày đủ dụng cụ: mỗi quả trong 2 quả cũng lắp theo bảng này; tạ đòn lắp tối đa 29 kg (cả 16 bánh).').font=F(size=10)

for s in wb.worksheets: s.sheet_view.showGridLines=False
wb.save('Theo dõi tập luyện luân phiên.xlsx')
print('rows',NK-4,'days',len(days))
