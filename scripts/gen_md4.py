exec(open('gen_md2.py').read().split("for n,a,b,p in weeks:\n    lines=[]")[0])
CUE={
'Goblet squat':'Ôm dọc 1 quả tạ sát ngực, chân rộng bằng vai. Ngồi xuống đến khi đùi song song sàn, ngực thẳng, gót không nhấc, rồi đứng lên.',
'Goblet squat chậm 3-1-1':'Như goblet squat, nhưng xuống trong 3 giây, dừng 1 giây ở đáy, đứng lên trong 1 giây.',
'Floor press':'Nằm ngửa trên sàn, co gối, mỗi tay 1 quả. Khuỷu chếch 45° so với thân, hạ đến khi bắp tay chạm sàn nhẹ, đẩy thẳng lên trên ngực.',
'Chèo tạ 1 tay':'Một tay và một gối tì lên ghế, lưng phẳng. Kéo tạ về hông, khuỷu sát thân, không xoay người.',
'RDL tạ đơn':'Gối hơi chùng, đẩy mông ra sau, tạ trượt sát đùi xuống giữa ống chân, lưng luôn thẳng. Đẩy hông về trước để đứng lên.',
'RDL tạ đòn':'Gối hơi chùng, đẩy mông ra sau, đòn trượt sát đùi xuống giữa ống chân, lưng luôn thẳng, rồi đẩy hông đứng lên. Kê đòn lên chồng sách để nhấc lên dễ hơn.',
'Đẩy vai đứng':'Tạ ngang vai, lòng bàn tay hướng trước. Siết mông và bụng, đẩy thẳng lên đầu, không ngả người ra sau.',
'Bulgarian split squat':'Mu bàn chân sau gác lên ghế, chân trước cách ghế 2 bước. Hạ thẳng người đến khi gối sau gần chạm sàn, đẩy gót chân trước đứng lên.',
'Hip thrust tạ đòn':'Bả vai tựa cạnh sofa, đòn đặt ngang hông (lót khăn). Đạp gót đẩy hông lên đến khi thân thẳng từ vai đến gối, siết mông 1 giây.',
'Nhón bắp chân 1 chân':'Đứng mũi chân trên bậc cửa, tay kia vịn tường. Hạ gót thấp hết cỡ rồi nhón cao hết cỡ, giữ 1 giây.',
'Hít đất':'Người thẳng từ đầu đến gót, hạ ngực gần chạm sàn, khuỷu chếch 45°. Chưa được 8 cái thì chống gối.',
'Nâng vai ngang (superset)':'Đứng, khuỷu hơi cong, nâng tạ sang hai bên đến ngang vai. Không nhún vai, không lấy đà.',
'Duỗi tay sau qua đầu (superset)':'Hai tay ôm 1 đầu tạ giơ qua đầu, hạ ra sau gáy rồi duỗi thẳng lại; khuỷu luôn chỉ lên trần. Vặn chốt thật chặt trước bài này.',
'Lunge lùi':'Bước 1 chân ra sau, hạ gối sau gần chạm sàn, đẩy chân trước về tư thế đứng, rồi đổi chân.',
'RDL 1 chân':'Đứng 1 chân, tay kia vịn ghế. Gập người về trước trong khi chân kia duỗi ra sau, hông giữ ngang.',
'Cầu mông 1 chân':'Nằm ngửa co 1 gối, chân kia duỗi thẳng. Đạp gót đẩy hông lên, siết mông 1 giây.',
'Chèo tạ đòn cúi người':'Gập hông như RDL, thân nghiêng khoảng 45°. Kéo đòn về rốn, khép bả vai, hạ chậm.',
'Đẩy vai Arnold':'Tạ trước mặt, lòng bàn tay hướng về mình. Vừa đẩy lên vừa xoay cổ tay, đến đỉnh thì lòng bàn tay hướng trước.',
'Pullover nằm sàn':'Nằm ngửa, hai tay ôm 1 đầu tạ trên ngực. Khuỷu hơi cong, hạ tạ ra sau đầu gần chạm sàn, kéo về bằng lưng.',
'Bay vai sau':'Cúi người gần song song sàn, mở hai tay sang hai bên như đôi cánh, khuỷu hơi cong.',
'Cuốn tay trước (superset)':'Khuỷu dính sát sườn, lòng bàn tay ngửa, cuốn tạ lên vai rồi hạ chậm.',
'Cuốn búa (superset)':'Như cuốn tay trước, nhưng lòng bàn tay hướng vào nhau.'}
CUE.update({
'Bulgarian split squat (ôm tạ)':'Ôm tạ dọc trước ngực. Mu bàn chân sau gác lên ghế, chân trước cách ghế 2 bước. Hạ thẳng người đến khi gối sau gần chạm sàn, đẩy gót chân trước đứng lên.',
'RDL 1 quả 2 tay':'Hai tay nắm tay đòn, tạ trước đùi, gối hơi chùng. Đẩy mông ra sau, tạ trượt sát đùi xuống giữa ống chân, lưng luôn thẳng, rồi đẩy hông đứng lên.',
'Hip thrust tạ đơn':'Bả vai tựa cạnh sofa, đặt tạ nằm ngang trên hông (lót khăn, hai tay giữ tạ). Đạp gót đẩy hông lên đến khi thân thẳng từ vai đến gối, siết mông 1 giây.',
'Floor press 1 tay':'Nằm ngửa, co gối, 1 tay cầm tạ, tay kia duỗi trên sàn. Khuỷu chếch 45°, hạ đến khi bắp tay chạm sàn nhẹ, đẩy thẳng lên. Siết bụng để người không bị xoay.',
'Đẩy vai 1 tay':'Đứng, tạ ngang vai, tay kia chống hông. Siết mông và bụng, đẩy thẳng lên đầu, không nghiêng người sang bên.',
'Nâng vai ngang 1 tay (superset)':'Tay kia vịn tường, khuỷu hơi cong, nâng tạ sang bên đến ngang vai rồi hạ chậm. Không nhún vai, không lấy đà.',
'RDL 1 chân':'Đứng chân trái, tay phải cầm tạ, tay trái vịn ghế. Gập người về trước trong khi chân phải duỗi ra sau, hông giữ ngang, rồi đứng lên. Xong 1 bên mới đổi bên.',
'Lunge lùi ôm tạ':'Ôm tạ dọc trước ngực. Bước 1 chân ra sau, hạ gối sau gần chạm sàn, đẩy chân trước về tư thế đứng, rồi đổi chân.',
'Swing tạ đơn':'Hai tay cầm 1 đầu tạ. Gập hông đưa tạ ra sau giữa hai đùi, rồi bật hông thật mạnh cho tạ bay lên ngang ngực. Lực từ mông, không phải tay. Vặn chốt thật chặt, xung quanh trống.',
'Bay vai sau 1 tay':'Cúi người gần song song sàn, tay kia vịn ghế. Mở tay cầm tạ sang ngang như cánh chim, khuỷu hơi cong, hạ chậm.',
'Nằm sấp chữ Y–T':'Nằm sấp, trán gần sàn. Nâng hai tay thẳng thành chữ Y, giữ 2 giây, hạ; rồi dang ngang thành chữ T, giữ 2 giây. Mỗi Y + T là 1 lần.',
'Cuốn tay 1 tay (superset)':'Khuỷu dính sát sườn, lòng bàn tay ngửa, cuốn tạ lên vai rồi hạ chậm. Xong 1 tay mới đổi tay.',
'Cuốn búa 1 tay (superset)':'Như cuốn tay, nhưng lòng bàn tay hướng vào trong như cầm búa.',
'Chèo tạ 1 tay':'Một tay và một gối tì lên ghế, lưng phẳng. Kéo tạ về hông, khuỷu sát thân, không xoay người. Xong 1 bên mới đổi bên.',
'Hít đất':'Người thẳng từ đầu đến gót, hạ ngực gần chạm sàn, khuỷu chếch 45°. Chưa được 8 cái thì chống gối; làm dễ quá thì gác chân lên ghế.'})
CIRC1='Dùng 1 mức tạ cho cả vòng để khỏi thay bánh · Goblet squat: ôm tạ trước ngực, ngồi xuống đến khi đùi song song sàn · Hít đất: người thẳng, ngực gần sàn · Swing: gập hông đưa tạ ra sau, bật hông cho tạ bay lên ngang ngực · Chèo 1 tay: tay kia chống đùi, lưng phẳng, kéo tạ về hông · Lunge bước tới: bước dài, gối sau gần sàn, đổi chân · Leo núi: tư thế hít đất, kéo nhanh gối về ngực luân phiên.'
WCUE={'leg':'Chạy tại chỗ 90s → xoay cổ, vai, cổ tay, hông, gối, cổ chân 10 vòng → mèo–bò 8 → world\'s greatest stretch 5/bên → squat tay không 2×10 → cầu mông 12 → lunge lùi 6/bên. Trước bài tạ đầu: 1 hiệp 10 lần ~50% tạ, 1 hiệp 5 lần ~75% tạ.',
'up':'Chạy tại chỗ 90s → xoay cổ, vai, cổ tay, hông 10 vòng → mèo–bò 8 → world\'s greatest stretch 5/bên → vòng tay 10 tiến/10 lùi → hít đất tựa bàn 10 → scapular push-up 10 → nằm sấp nâng tay chữ Y rồi chữ T, 8 lần mỗi chữ. Trước bài tạ đầu: 1 hiệp 10 lần ~50% tạ, 1 hiệp 5 lần ~75% tạ.',
'cardio':'Chạy tại chỗ 90s → xoay cổ, vai, cổ tay, hông, gối, cổ chân 10 vòng → mèo–bò 8 → world\'s greatest stretch 5/bên.'}
CCUE='Giữ 30–40 giây mỗi tư thế: đùi trước (đứng kéo gót về mông) · đùi sau (ngồi duỗi chân, gập người) · bồ câu · ngực (tay chống khung cửa) · vai (kéo tay ngang ngực) · em bé · rắn hổ mang.'
ACUE={'Làm quen':'Dead bug: nằm ngửa, lưng dưới ép sàn, duỗi tay và chân đối diện ra xa rồi đổi bên · Plank: chống khuỷu, người thẳng, siết mông và bụng.',
'GĐ1':'Dead bug: nằm ngửa, lưng dưới ép sàn, duỗi tay và chân đối diện · Plank: chống khuỷu, người thẳng · Crunch: cuộn vai lên khỏi sàn, không kéo cổ · Nâng chân co gối: nằm ngửa, kéo gối lên rồi hạ chậm · Plank nghiêng: chống 1 khuỷu, người nghiêng thẳng.',
'GĐ2':'Crunch ôm tạ: tạ trên ngực, cuộn vai lên, không kéo cổ · Nâng chân thẳng: tay dưới mông, hạ chân đến khi lưng dưới sắp rời sàn · Plank: chống khuỷu, người thẳng · Russian twist: ngồi ngả 45°, xoay tạ sang hai bên hông · Plank nghiêng: chống 1 khuỷu, người nghiêng thẳng.',
'GĐ3':'Reverse crunch: cuộn hông nhấc mông, kéo gối về ngực · Crunch ôm tạ: tạ trên ngực, cuộn vai lên · Hollow hold: lưng dưới ép sàn, nâng vai và chân thẳng thành hình thuyền · Chặt củi: kéo tạ chéo từ hông lên qua vai bên kia · Plank chạm vai: tư thế hít đất, tay chạm vai đối diện, hông không lắc.'}
ACUE['Tuần Tết']=ACUE['GĐ3']
CIRC_EX='Thruster: tạ ở vai, squat rồi đứng lên đẩy tạ lên đầu liền một nhịp · {row} · Lunge bước tới: bước dài, gối sau gần sàn, đổi chân · Hít đất: người thẳng, ngực gần sàn · Swing: hai tay cầm 1 đầu tạ, gập hông đưa tạ ra sau rồi bật hông cho tạ bay lên ngang ngực · Leo núi: tư thế hít đất, kéo nhanh gối về ngực luân phiên.'
ROW_G1='Chèo 2 tay cúi người: gập hông, kéo 2 tạ về hông cùng lúc'
ROW_RR='Renegade row: chống tay lên 2 tạ ở tư thế hít đất, chân mở rộng, chèo luân phiên về hông, hông không xoay'
CARD_WALK='Mức vừa: nói được câu ngắn nhưng không hát được.'
CARD_CIRC='5 bài: bật nhảy → squat nhảy → leo núi → nâng cao đùi → burpee. Sợ ồn thì thay bằng squat nhanh, lunge lùi nhanh, đấm không khí, plank chạm vai.'
P='\n\n      '
def L(task,cue=None): return '    - [ ] '+task+((P+cue) if cue else '')
def day(d,sess):
    p=phase(d); wk=week(d); hint=wk<=2; out=[]
    lab=SESS_LABEL[sess]
    if d==D(2027,1,1): lab+=' · nghỉ lễ thì dời sang CN 3/1'
    if p=='Tuần Tết' and sess in ('Chân A','Thân trên A','Thân trên B'): lab=SESS_LABEL[sess]+' · bớt 1 hiệp, giữ tạ'
    if d==D(2027,2,4): lab='Toàn thân circuit 3 vòng'
    if d==D(2027,2,6): lab='Mùng 1 Tết'
    out.append(f'- [ ] **{DOW[d.weekday()]} {f(d)} · {lab}**')
    if sess=='Nghỉ':
        out.append(L('Nghỉ, ăn Tết có chừng mực' if d==D(2027,2,6) else 'Nghỉ · đi bộ nhẹ 30–45 phút nếu muốn'))
    elif sess=='Làm quen':
        out.append(L('Khởi động 10 phút',WCUE['leg']))
        for ex,h in [('Goblet squat','1 quả 8 kg'),('Floor press','2×5,5 kg'),('Chèo tạ 1 tay','1 quả 8 kg'),('RDL tạ đơn','2×5,5 kg'),('Đẩy vai đứng','2×4 kg')]:
            out.append(L(f'{ex} — 2×10{"/bên" if ex=="Chèo tạ 1 tay" else ""} · nghỉ 60–90s · {h}',CUE[ex]))
        out.append(L('Bụng 2 vòng: Dead bug 8/bên · Plank 20–30 giây',ACUE['Làm quen'])); out.append(L('Giãn cơ 5 phút',CCUE))
    elif sess=='Cardio':
        out.append(L('Khởi động 5 phút',WCUE['cardio']))
        c=CARDIO.get(p,CARDIO['GĐ3'])
        if p in ('Làm quen','GĐ1'): out.append(L('Cardio: '+c[0].lower()+c[1:],CARD_WALK))
        else: out.append(L('Cardio circuit: 40 giây làm / 20 giây nghỉ × 5 bài × '+('4 vòng, rồi đi bộ 10 phút' if p=='GĐ2' else '5 vòng'),CARD_CIRC))
        out.append(L('Bụng '+ABS[p],ACUE[p])); out.append(L('Giãn cơ 10 phút',CCUE))
    elif sess=='Toàn thân':
        rounds={'Làm quen':3,'GĐ1':3,'GĐ2':4,'GĐ3':5,'Tuần Tết':3}[p]; rest={3:'2 phút',4:'90 giây',5:'60 giây'}[rounds]
        out.append(L('Khởi động 10 phút',WCUE['leg']))
        task=f'Circuit {rounds} vòng, nghỉ {rest} sau mỗi vòng: Goblet squat 10 → Hít đất 10 → Swing 15 → Chèo 1 tay 8/bên → Lunge bước tới 8/bên → Leo núi 30 giây'
        if hint: task+=' · tạ 1 quả 8–10 kg cho cả vòng'
        out.append(L(task,CIRC1))
        out.append(L('Bụng '+ABS[p],ACUE[p])); out.append(L('Giãn cơ 5 phút',CCUE))
    else:
        pp='GĐ3' if p=='Tuần Tết' else p
        out.append(L('Khởi động 10 phút',WCUE['leg'] if sess.startswith('Chân') else WCUE['up']))
        for ex,t,h in SESS[sess]:
            sets,lo,hi=t[pp]
            if p=='Tuần Tết': sets-=1
            side='/bên' if t['side'] else ''
            if lo is None: tg=f'{sets} hiệp, chừa {"2" if pp=="GĐ1" else "1–2" if pp=="GĐ2" else "1"} lần'
            else: tg=f'{sets}×{lo}{side}' if lo==hi else f'{sets}×{lo}–{hi}{side}'
            rx=REST_EX[ex]; line=f'{ex} — {tg} · '+(rx if rx.startswith('làm liền') else f'nghỉ {rx}')
            if hint: line+=f' · {h[0].lower()+h[1:]}'
            out.append(L(line,CUE[ex]))
        if sess.startswith('Chân'): out.append(L('Bụng '+ABS[p],ACUE[p]))
        out.append(L('Giãn cơ 5 phút',CCUE))
    if d.weekday()==0 and d>=D(2026,12,7): out.append(L('Cân + đo vòng bụng, ghi vào Excel'))
    if d in photo: out.append(L('Chụp ảnh 3 góc'+(' (ảnh "after")' if d==D(2027,2,5) else (' (mốc ban đầu) + đo vòng bụng' if d==D(2026,12,6) else ''))))
    out += [L(h) for h in HAB]
    return out
for n,a,b,pz in weeks[1:]:
    lines=[]; d=a
    while d<=b:
        lines+=day(d,SPECIAL.get(d,TMPL[d.weekday()])); d+=dt.timedelta(1)
    open(f'v4_w{n}.md','w').write('\n'.join(lines))
