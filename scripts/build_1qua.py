import datetime as dt
from openpyxl import Workbook
from openpyxl.styles import Font, PatternFill, Alignment, Border, Side
from openpyxl.worksheet.datavalidation import DataValidation
from openpyxl.formatting.rule import CellIsRule, FormulaRule
from openpyxl.chart import LineChart, Reference
from openpyxl.utils import get_column_letter as L

D=dt.date
F=lambda **k: Font(name='Arial', **k)
INPUT=PatternFill('solid', fgColor='FFF6CC')
HEAD=PatternFill('solid', fgColor='1F2937')
BAND=PatternFill('solid', fgColor='F3F4F6')
GREEN=PatternFill('solid', fgColor='C6EFCE'); RED=PatternFill('solid', fgColor='FFC7CE')
thin=Side(style='thin', color='D1D5DB'); BOX=Border(left=thin,right=thin,top=thin,bottom=thin)
center=Alignment(horizontal='center', vertical='center', wrap_text=True)
left=Alignment(horizontal='left', vertical='center', wrap_text=True)
DOW=['Thứ 2','Thứ 3','Thứ 4','Thứ 5','Thứ 6','Thứ 7','Chủ nhật']

def phase(d):
    if d<=D(2026,12,6): return 'Làm quen'
    if d<=D(2026,12,20): return 'GĐ1'
    if d<=D(2027,1,17): return 'GĐ2'
    if d<=D(2027,1,31): return 'GĐ3'
    return 'Tuần Tết'
def week(d):
    return 0 if d<D(2026,12,7) else (d-D(2026,12,7)).days//7+1

# exercise targets: name -> {phase:(sets,lo,hi,per_side)}
def T(g1,g2,g3,side=False): return {'GĐ1':g1,'GĐ2':g2,'GĐ3':g3,'side':side}
SESS={
'Chân A':[('Goblet squat',T((3,10,12),(4,10,12),(4,12,15)),'1 quả 8–10 kg'),
          ('Bulgarian split squat (ôm tạ)',T((3,8,8),(3,10,10),(3,10,12),True),'Tay không → ôm 5 kg'),
          ('RDL 1 quả 2 tay',T((3,10,12),(3,12,15),(3,12,15)),'1 quả 9–10 kg'),
          ('Hip thrust tạ đơn',T((3,12,15),(3,12,15),(3,15,15)),'1 quả 10–12 kg trên hông'),
          ('Nhón bắp chân 1 chân',T((2,12,15),(3,12,15),(3,15,15),True),'1 quả 8 kg')],
'Thân trên A':[('Hít đất',T((4,None,None),(4,None,None),(4,None,None)),'Chống gối nếu chưa được 8 cái'),
          ('Floor press 1 tay',T((3,10,12),(3,10,12),(4,10,12),True),'7–8 kg'),
          ('Đẩy vai 1 tay',T((3,10,10),(3,8,10),(4,8,10),True),'5–6,5 kg'),
          ('Chèo tạ 1 tay',T((3,10,12),(3,10,12),(3,10,12),True),'9–10 kg'),
          ('Nâng vai ngang 1 tay (superset)',T((3,12,15),(3,12,15),(4,12,15),True),'2,5–3 kg'),
          ('Duỗi tay sau qua đầu (superset)',T((3,10,12),(3,10,12),(4,10,12)),'5–6,5 kg')],
'Chân B':[('RDL 1 chân',T((3,8,8),(3,10,10),(4,10,10),True),'5–7 kg, tay kia vịn ghế'),
          ('Lunge lùi ôm tạ',T((3,8,8),(3,10,10),(3,10,12),True),'5–7 kg'),
          ('Goblet squat chậm 3-1-1',T((3,8,8),(3,8,10),(3,10,10)),'7–8 kg'),
          ('Swing tạ đơn',T((3,15,15),(4,15,15),(4,20,20)),'8–10 kg'),
          ('Cầu mông 1 chân',T((2,12,12),(3,12,12),(3,15,15),True),'Tay không')],
'Thân trên B':[('Chèo tạ 1 tay',T((3,10,12),(4,8,12),(4,10,12),True),'9–10 kg'),
          ('Pullover nằm sàn',T((3,12,12),(3,12,12),(3,12,15)),'6,5–7 kg'),
          ('Bay vai sau 1 tay',T((3,12,15),(3,15,15),(4,15,15),True),'2,5–3 kg'),
          ('Nằm sấp chữ Y–T',T((2,10,10),(3,10,10),(3,12,12)),'Không tạ'),
          ('Cuốn tay 1 tay (superset)',T((3,10,12),(3,10,12),(4,10,12),True),'5–6,5 kg'),
          ('Cuốn búa 1 tay (superset)',T((3,10,12),(3,10,12),(4,10,12),True),'5–6,5 kg')],
}
CIRCUIT=[('Goblet squat',10,'','1 quả 8–10 kg cho cả vòng'),('Hít đất',10,'',''),('Swing tạ đơn',15,'',''),
         ('Chèo tạ 1 tay',8,'/bên',''),('Lunge bước tới',8,'/bên','Tay không'),('Leo núi',30,' giây','')]
ABS={'Làm quen':'2 vòng: Dead bug 8/bên · Plank 20–30 giây','GĐ1':'3 vòng: Dead bug 8/bên · Plank 30s · Crunch 12 · Nâng chân co gối 10 · Plank nghiêng 20s/bên',
     'GĐ2':'3 vòng: Crunch ôm tạ 12–15 · Nâng chân thẳng 10–12 · Plank 45s · Russian twist 16 · Plank nghiêng 30s/bên',
     'GĐ3':'3–4 vòng: Reverse crunch 12–15 · Crunch ôm tạ 15 · Hollow hold 20–30s · Chặt củi 10/bên · Plank chạm vai 20'}
ABS['Tuần Tết']=ABS['GĐ3']
CARDIO={'Làm quen':'Đi bộ nhanh 30 phút','GĐ1':'Đi bộ nhanh / chạy chậm 30–35 phút','GĐ2':'Circuit 40/20 × 5 bài × 4 vòng + đi bộ 10 phút','GĐ3':'Circuit 40/20 × 5 bài × 5 vòng'}
TMPL={0:'Chân A',1:'Thân trên A',2:'Cardio',3:'Chân B',4:'Thân trên B',5:'Toàn thân',6:'Nghỉ'}
SPECIAL={D(2026,12,3):'Nghỉ',D(2026,12,4):'Nghỉ',D(2026,12,5):'Nghỉ',D(2026,12,6):'Làm quen',
         D(2027,2,1):'Chân A',D(2027,2,2):'Thân trên A',D(2027,2,3):'Thân trên B',D(2027,2,4):'Toàn thân',D(2027,2,5):'Nghỉ',D(2027,2,6):'Nghỉ'}
SESS_LABEL={'Chân A':'Chân A + bụng','Thân trên A':'Thân trên A (đẩy)','Cardio':'Cardio + bụng + giãn cơ','Chân B':'Chân B + bụng',
            'Thân trên B':'Thân trên B (kéo)','Toàn thân':'Toàn thân circuit + bụng','Nghỉ':'Nghỉ · đi bộ nhẹ','Làm quen':'Buổi làm quen kỹ thuật'}
days=[]; d=D(2026,12,7)
while d<=D(2027,2,6):
    days.append((d, SPECIAL.get(d, TMPL[d.weekday()]))); d+=dt.timedelta(1)


def EXLIST(d,s):
    p=phase(d)
    if d in (D(2026,12,3),D(2026,12,4),D(2026,12,5)): return 'Bỏ lỡ'
    if s=='Nghỉ': return 'Nghỉ · đi bộ nhẹ' if d!=D(2027,2,6) else 'Mùng 1 Tết · nghỉ'
    if s=='Làm quen': return 'Goblet squat 2×10 · Floor press 2×10 · Chèo tạ 1 tay 2×10/bên · RDL tạ đơn 2×10 · Đẩy vai đứng 2×10 · Bụng 2 vòng'
    if s=='Cardio': return CARDIO.get(p,CARDIO['GĐ3'])+' · Bụng: '+ABS[p]
    if s=='Toàn thân':
        rounds={'Làm quen':3,'GĐ1':3,'GĐ2':4,'GĐ3':5,'Tuần Tết':3}[p]
        return f'Circuit {rounds} vòng: Goblet squat 10 → Hít đất 10 → Swing 15 → Chèo 1 tay 8/bên → Lunge bước tới 8/bên → Leo núi 30s · Bụng'
    pp='GĐ3' if p=='Tuần Tết' else p; out=[]
    for ex,t,h in SESS[s]:
        sets,lo,hi=t[pp]
        if p=='Tuần Tết': sets-=1
        side='/bên' if t['side'] else ''
        name=ex.replace(' (superset)','')
        if lo is None: out.append(f'{name} {sets} hiệp')
        else: out.append(f'{name} {sets}×{lo}{side}' if lo==hi else f'{name} {sets}×{lo}–{hi}{side}')
    if s.startswith('Chân'): out.append('Bụng')
    return ' · '.join(out)

wb=Workbook()
def title(ws, text, sub):
    ws['A1']=text; ws['A1'].font=F(bold=True,size=14)
    ws['A2']=sub; ws['A2'].font=F(size=10,color='6B7280')
def header(ws,row,cols,widths):
    for i,(c,w) in enumerate(zip(cols,widths),1):
        x=ws.cell(row,i,c); x.font=F(bold=True,color='FFFFFF'); x.fill=HEAD; x.alignment=center; x.border=BOX
        ws.column_dimensions[L(i)].width=w
    ws.row_dimensions[row].height=32
yesno=lambda: DataValidation(type='list', formula1='"Có,Không"', allow_blank=True)
def yn_format(ws,rng):
    ws.conditional_formatting.add(rng, CellIsRule(operator='equal', formula=['"Có"'], fill=GREEN))
    ws.conditional_formatting.add(rng, CellIsRule(operator='equal', formula=['"Không"'], fill=RED))

# ---------- Hướng dẫn ----------
ws=wb.active; ws.title='Hướng dẫn'
title(ws,'Theo dõi tập 1 quả tạ đơn (7/12/2026 – 6/2/2027)','Dụng cụ: 1 tay đòn + 8 bánh (2,5 / 2 / 1,5 / 1,25 kg, mỗi loại 2 bánh), tháo lắp trên 1 quả tạ đơn, nặng nhất 14,5 kg.')
rows=[('Ô màu vàng nhạt là ô bạn điền. Các ô còn lại tự tính, đừng sửa.',),
('',),
('Sheet','Dùng để làm gì','Khi nào điền'),
('Lịch tổng','Mỗi ngày 1 dòng: tick Có/Không cho buổi tập, đủ đạm, 8.000 bước, ngủ 7 tiếng. Bảng bên phải tự tính tỷ lệ hoàn thành.','Cuối mỗi ngày'),
('Nhật ký','Mỗi bài tập 1 dòng: chọn mức tạ trong danh sách thả xuống (chỉ các mức lắp được) và điền số lần từng hiệp. Cột "Buổi sau" báo luôn mức tạ kế tiếp cần lắp, hoặc "Tăng độ khó" khi đã hết tạ.','Ngay sau mỗi hiệp'),
('Số đo','Cân nặng và vòng bụng mỗi sáng thứ 2. Biểu đồ tự vẽ khi có số.','Sáng thứ 2'),
('Bảng ghép tạ','Cách lắp 8 bánh lên 1 quả tạ ra từng mức cân, và mức kế tiếp khi tăng tạ.','Tra khi đổi tạ'),
('',),
('Ví dụ một dòng Nhật ký đã điền:',),
]
r=4
for row in rows:
    for j,v in enumerate(row,1):
        c=ws.cell(r,j,v); c.font=F(bold=(row and row[0] in ('Sheet','Ví dụ một dòng Nhật ký đã điền:'))); c.alignment=left
    r+=1
ex_head=['Bài','Mục tiêu','Tạ (kg)','Hiệp 1','Hiệp 2','Hiệp 3','Hiệp 4','Tổng lần','Buổi sau','Xong']
ex=['Chèo tạ 1 tay','3×10–12/bên',9,12,12,12,'',36,'Lên 9,5 kg','Có']
for j,v in enumerate(ex_head,1):
    c=ws.cell(r,j,v); c.font=F(bold=True,color='FFFFFF'); c.fill=HEAD; c.alignment=center
for j,v in enumerate(ex,1):
    c=ws.cell(r+1,j,v); c.font=F(); c.alignment=center; c.border=BOX
    if j in (3,4,5,6,7,10): c.fill=INPUT
r+=3
notes=['Cách đọc: tạ 9 kg, 3 hiệp đều đạt 12 lần mỗi bên (đỉnh của 10–12), nên buổi sau lên 9,5 kg và quay về 10 lần.',
'Tạ ghi là tổng bánh tạ trên quả tạ (chưa tính tay đòn). Bài 1 bên (ghi "/bên"): điền số lần của 1 bên. Bài tay không thì để trống cột Tạ.',
'"Tăng độ khó" nghĩa là giữ tạ nhưng xuống chậm 3–4 giây, dừng 2 giây ở điểm khó, hoặc làm thêm 2–3 lần mỗi hiệp. Dùng khi tạ đã 14,5 kg hoặc bài tay không.',
'Cột "Gợi ý tạ" chỉ là điểm xuất phát cho người 56 kg mới tập, lấy từ giáo án. Tuần đầu cứ thử rồi chỉnh.',
'Hít đất, cardio và bụng không có đỉnh số lần cố định nên cột "Buổi sau" để trống; chỉ cần tick cột "Xong".']
for n in notes:
    c=ws.cell(r,1,n); c.font=F(size=10); r+=1
for col,w in zip('ABCDEFGHIJ',[22,60,16,9,9,9,9,10,11,8]): ws.column_dimensions[col].width=w

# ---------- Lịch tổng ----------
ws=wb.create_sheet('Lịch tổng')
title(ws,'Lịch tổng (1 quả tạ đơn): 7/12/2026 – 6/2/2027','Cột "Bài tập hôm nay" ghi đủ động tác và số hiệp × lần. Cuối ngày chọn Có/Không ở 4 cột vàng. Dòng hôm nay tự tô đậm.')
cols=['Ngày','Thứ','Tuần','Giai đoạn','Buổi','Bài tập hôm nay','Tập xong','Đủ đạm','8.000 bước','Ngủ 7 tiếng','Điểm ngày (0–4)','Ghi chú']
header(ws,4,cols,[11,10,7,11,28,60,10,10,11,11,11,30])
r0=5
for i,(d,s) in enumerate(days):
    r=r0+i
    ws.cell(r,1,d).number_format='dd/mm/yyyy'
    ws.cell(r,2,f'=CHOOSE(WEEKDAY(A{r},2),"Thứ 2","Thứ 3","Thứ 4","Thứ 5","Thứ 6","Thứ 7","Chủ nhật")')
    ws.cell(r,3,week(d)); ws.cell(r,4,phase(d))
    lab=SESS_LABEL[s]
    if d==D(2027,1,1): lab+=' · nghỉ lễ thì dời CN 3/1'
    if phase(d)=='Tuần Tết' and s in ('Chân A','Thân trên A','Thân trên B'): lab=s+' (bớt 1 hiệp)'
    if d==D(2027,2,4): lab='Toàn thân circuit 3 vòng'
    if d==D(2027,2,6): lab='Mùng 1 Tết · nghỉ'
    if d in (D(2026,12,3),D(2026,12,4),D(2026,12,5)): lab='Nghỉ (bỏ lỡ)'
    if d==D(2026,12,6): lab='Buổi làm quen kỹ thuật (đã tập bù)'
    ws.cell(r,5,lab)
    ws.cell(r,6,EXLIST(d,s))
    ws.cell(r,11,f'=IF(COUNTA(G{r}:J{r})=0,"",COUNTIF(G{r}:J{r},"Có"))')
    for c in range(1,13):
        x=ws.cell(r,c); x.font=F(); x.border=BOX; x.alignment=center if c not in (5,6,12) else left
        if c in (7,8,9,10,12): x.fill=INPUT
    if s=='Nghỉ':
        for c in (1,2,3,4,5,6): ws.cell(r,c).font=F(color='6B7280')
rN=r0+len(days)-1
dv=yesno(); ws.add_data_validation(dv); dv.add(f'G{r0}:J{rN}')
yn_format(ws,f'G{r0}:J{rN}')
ws.conditional_formatting.add(f'A{r0}:L{rN}', FormulaRule(formula=[f'$A{r0}=TODAY()'], font=Font(name='Arial',bold=True), border=Border(top=Side(style='medium',color='2563EB'),bottom=Side(style='medium',color='2563EB'))))
ws.freeze_panes='A5'; ws.auto_filter.ref=f'A4:L{rN}'
# summary
ws['N4']='Tổng kết'; ws['N4'].font=F(bold=True,color='FFFFFF'); ws['N4'].fill=HEAD; ws['O4'].fill=HEAD
summ=[('Buổi tập theo lịch',f'=COUNTA(E{r0}:E{rN})-COUNTIF(E{r0}:E{rN},"Nghỉ*")-COUNTIF(E{r0}:E{rN},"Mùng 1*")','0'),
('Buổi đã tập xong',f'=COUNTIFS(G{r0}:G{rN},"Có",E{r0}:E{rN},"<>Nghỉ*")','0'),
('Tỷ lệ buổi tập',f'=IF(O5=0,"",O6/O5)','0%'),
('Ngày đã qua (tính cả hôm nay)',f'=MAX(0,MIN(TODAY(),A{rN})-A{r0}+1)','0'),
('Ngày đủ đạm',f'=COUNTIF(H{r0}:H{rN},"Có")','0'),
('Ngày đủ 8.000 bước',f'=COUNTIF(I{r0}:I{rN},"Có")','0'),
('Ngày ngủ đủ 7 tiếng',f'=COUNTIF(J{r0}:J{rN},"Có")','0'),
('Ngày đạt 4/4',f'=COUNTIF(K{r0}:K{rN},4)','0'),
('Số ngày còn đến Tết',f'=MAX(0,DATE(2027,2,6)-TODAY())','0')]
for i,(k,f,nf) in enumerate(summ):
    a=ws.cell(5+i,14,k); a.font=F(); a.border=BOX
    b=ws.cell(5+i,15,f); b.font=F(bold=True); b.number_format=nf; b.border=BOX; b.alignment=center
ws.column_dimensions['M'].width=3; ws.column_dimensions['N'].width=28; ws.column_dimensions['O'].width=10

# ---------- Nhật ký ----------
ws=wb.create_sheet('Nhật ký')
title(ws,'Nhật ký tập 1 quả tạ đơn: tạ và số lần từng hiệp','Điền ô vàng. Cột Tạ có danh sách thả xuống các mức lắp được. "Buổi sau" báo mức tạ kế tiếp khi đủ số hiệp và hiệp nào cũng đạt số lần tối đa.')
cols=['Ngày','Thứ','Tuần','Giai đoạn','Buổi','Bài','Mục tiêu','Số hiệp MT','Lần tối đa MT','Tạ (kg)','Hiệp 1','Hiệp 2','Hiệp 3','Hiệp 4','Hiệp 5','Tổng lần','Khối lượng (kg)','Buổi sau','Xong','Gợi ý tạ tuần đầu','Ghi chú']
header(ws,4,cols,[11,9,6,10,13,30,40,8,9,9,7,7,7,7,7,8,11,10,8,24,26])
r=5; seen=set(); band=False
def put(d,s,ex,target,sets,hi,hint,kind='lift'):
    global r
    vals=[d,f'=CHOOSE(WEEKDAY(A{r},2),"Thứ 2","Thứ 3","Thứ 4","Thứ 5","Thứ 6","Thứ 7","Chủ nhật")',week(d),phase(d),s,ex,target,sets,hi]
    for c,v in enumerate(vals,1): ws.cell(r,c,v)
    ws.cell(r,1).number_format='dd/mm/yyyy'
    if kind=='lift':
        ws.cell(r,16,f'=IF(COUNT(K{r}:O{r})=0,"",SUM(K{r}:O{r}))')
        ws.cell(r,17,f'=IF(OR(J{r}="",P{r}=""),"",J{r}*P{r})'); ws.cell(r,17).number_format='0.0'
        ws.cell(r,18,f"""=IF(OR(I{r}="",H{r}="",COUNT(K{r}:O{r})=0),"",IF(AND(COUNT(K{r}:O{r})>=H{r},COUNTIF(K{r}:O{r},">="&I{r})>=H{r}),IF(OR(J{r}="",J{r}=0,J{r}>=14.5),"Tăng độ khó","Lên "&INDEX('Bảng ghép tạ'!$A$5:$A$19,MATCH(J{r},'Bảng ghép tạ'!$A$5:$A$19,1)+1)&" kg"),"Giữ tạ"))""")
    key=ex
    ws.cell(r,20, hint if (hint and key not in seen) else ''); seen.add(key)
    for c in range(1,22):
        x=ws.cell(r,c); x.font=F(); x.border=BOX; x.alignment=left if c in (6,7,20,21) else center
        if band and c not in (10,11,12,13,14,15,19,21): x.fill=BAND
        if kind=='lift' and c in (10,11,12,13,14,15): x.fill=INPUT
        if c in (19,21): x.fill=INPUT
    r+=1
for d,s in days:
    if s=='Nghỉ': continue
    ph=phase(d); band=not band
    if s=='Làm quen':
        for ex,hint in [('Goblet squat','1 quả 8 kg'),('Floor press','2×5,5 kg'),('Chèo tạ 1 tay','1 quả 8 kg'),('RDL tạ đơn','2×5,5 kg'),('Đẩy vai đứng','2×4 kg')]:
            put(d,'Làm quen',ex,'2×10 (/bên với chèo 1 tay), tạ nhẹ',2,10,hint)
        seen.discard('Goblet squat'); seen.discard('Floor press'); seen.discard('Chèo tạ 1 tay'); seen.discard('RDL tạ đơn'); seen.discard('Đẩy vai đứng')
        continue
    if s=='Cardio':
        put(d,'Cardio','Cardio',CARDIO.get(ph,CARDIO['GĐ3']),None,None,'',kind='other')
        put(d,'Cardio','Bụng',ABS[ph],None,None,'',kind='other'); continue
    if s=='Toàn thân':
        rounds={'Làm quen':3,'GĐ1':3,'GĐ2':4,'GĐ3':5,'Tuần Tết':3}[ph]
        for ex,reps,suf,hint in CIRCUIT:
            kind='other' if ex=='Leo núi' else 'lift'
            put(d,'Toàn thân',ex+' (circuit)',f'{rounds} vòng × {reps}{suf} (mỗi vòng = 1 hiệp)',rounds,reps if kind=='lift' else None,hint,kind=kind)
        put(d,'Toàn thân','Bụng',ABS[ph],None,None,'',kind='other'); continue
    p = 'GĐ3' if ph=='Tuần Tết' else ph
    for ex,t,hint in SESS[s]:
        sets,lo,hi=t[p]
        if ph=='Tuần Tết': sets-=1
        side='/bên' if t['side'] else ''
        if lo is None:
            target=f'{sets} hiệp, chừa {"2" if p=="GĐ1" else "1–2" if p=="GĐ2" else "1"} lần'
        else:
            target=f'{sets}×{lo}{side}' if lo==hi else f'{sets}×{lo}–{hi}{side}'
        put(d,s,ex,target,sets,hi,hint)
    if s in ('Chân A','Chân B'): put(d,s,'Bụng',ABS[ph],None,None,'',kind='other')
rN=r-1
dv=yesno(); ws.add_data_validation(dv); dv.add(f'S5:S{rN}')
yn_format(ws,f'S5:S{rN}')
ws.conditional_formatting.add(f'R5:R{rN}', FormulaRule(formula=['OR(LEFT($R5,3)="Lên",$R5="Tăng độ khó")'], fill=GREEN, font=Font(name='Arial',bold=True,color='006100')))
wdv=DataValidation(type='list', formula1="="+"'Bảng ghép tạ'!$A$5:$A$19", allow_blank=True, showErrorMessage=True, errorStyle='warning', errorTitle='Mức tạ không lắp được', error='Bộ tạ chỉ lắp được các mức trong Bảng ghép tạ. Vẫn giữ số này?')
ws.add_data_validation(wdv); wdv.add(f'J5:J{rN}')
ws.conditional_formatting.add(f'A5:U{rN}', FormulaRule(formula=['$A5=TODAY()'], font=Font(name='Arial',bold=True)))
ws.freeze_panes='G5'; ws.auto_filter.ref=f'A4:U{rN}'
nk_last=rN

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
ws.cell(22,1,'Mức tạ là tổng bánh tạ, chưa tính tay đòn.').font=F(size=10)

for s in wb.worksheets: s.sheet_view.showGridLines=False
wb.save('Theo dõi tập 1 quả tạ đơn.xlsx')
print('rows nhat ky', nk_last-4, 'days', len(days))
