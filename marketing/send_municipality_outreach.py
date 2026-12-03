import csv,io,os,json,time,html,urllib.request,urllib.error,datetime
cfg={}
for line in open('.secrets/resend.env',encoding='utf-8'):
    if '=' in line:
        k,v=line.strip().split('=',1);cfg[k]=v
key=cfg['RESEND_API_KEY']
rows=list(csv.DictReader(io.open('mahallemiz-belediye-mail-listesi.csv',encoding='utf-8-sig')))
official=[r for r in rows if any(r['email'].endswith('.'+s) for s in ('bel.tr','bld.tr','bel.gov.tr','gov.tr'))]
log_path='marketing/belediye-gonderim-kayitlari.csv'
new_log=not os.path.exists(log_path)
logf=io.open(log_path,'a',encoding='utf-8-sig',newline='')
logw=csv.writer(logf)
if new_log: logw.writerow(['email','il','belediye','status','resend_id','error','sent_at'])
unsub='<mailto:basin@mahallemiz.net?subject=Listeden%20%C3%A7%C4%B1kar>'
base_url='https://mahallemiz.net/?utm_source=email&utm_medium=outreach&utm_campaign=belediye2026'
sent=0; failed=0
for idx,r in enumerate(official,1):
    belediye=r['belediye'].strip()
    body_intro=(belediye[:1].upper()+belediye[1:].lower()) if belediye else 'Belediyeniz'
    subject='Belediyeniz için ücretsiz mahalle komşuluk ağı'
    plain=f'''Sayın {body_intro} yetkilileri,

Mahallemiz, Türkiye'nin 81 ilindeki mahalleleri tek platformda buluşturan ücretsiz komşuluk ağıdır.

Belediyeniz için:
- Mahalle sakinlerinizle doğrudan iletişim
- Mahalle gündemi ve resmî duyurular
- Yerel işletmeler için ücretsiz dijital vitrin
- Site yönetimleri için aidat, arıza ve toplantı araçları
- Veli grupları için yoklama, izin formu ve görüşme takvimi
- Reklam, komisyon ve üyelik ücreti yok

Kurumunuzun resmî e-posta adresiyle üye olduğunuzda yetki belgesi istemeden otomatik onay sağlanır.

Ücretsiz katılım ve demo:
{base_url}#hesap

Basın ve tanıtım dosyası:
https://mahallemiz.net/basin

Bu e-posta, kurumunuzun kamuya açık resmî iletişim adresine gönderilmiştir. Bilgilendirme almak istemiyorsanız bu e-postayı yanıtlayın veya basin@mahallemiz.net adresine yazın.

Saygılarımızla,
Mahallemiz
basin@mahallemiz.net'''
    safe_belediye=html.escape(body_intro)
    htmlbody=f'''<div style="font-family:Segoe UI,Arial,sans-serif;color:#1B2A22;line-height:1.65;max-width:620px">
<p>Sayın {safe_belediye} yetkilileri,</p>
<p>Mahallemiz, Türkiye'nin 81 ilindeki mahalleleri tek platformda buluşturan ücretsiz komşuluk ağıdır.</p>
<p><b>Belediyeniz için:</b></p>
<ul>
<li>Mahalle sakinlerinizle doğrudan iletişim</li>
<li>Mahalle gündemi ve resmî duyurular</li>
<li>Yerel işletmeler için ücretsiz dijital vitrin</li>
<li>Site yönetimleri için aidat, arıza ve toplantı araçları</li>
<li>Veli grupları için yoklama, izin formu ve görüşme takvimi</li>
<li>Reklam, komisyon ve üyelik ücreti yok</li>
</ul>
<p><b>Kurumunuzun resmî e-posta adresiyle üye olduğunuzda yetki belgesi istemeden otomatik onay sağlanır.</b></p>
<p><a href="{base_url}#hesap" style="display:inline-block;background:#16694C;color:#fff;text-decoration:none;border-radius:8px;padding:11px 17px;font-weight:700">Ücretsiz katıl / demo</a></p>
<p><a href="https://mahallemiz.net/basin">Basın ve tanıtım dosyası</a></p>
<p style="font-size:11px;color:#5F665E">Bu e-posta, kurumunuzun kamuya açık resmî iletişim adresine gönderilmiştir. Bilgilendirme almak istemiyorsanız bu e-postayı yanıtlayın veya basin@mahallemiz.net adresine yazın.</p>
<p>Saygılarımızla,<br><b>Mahallemiz</b><br><a href="mailto:basin@mahallemiz.net">basin@mahallemiz.net</a></p>
</div>'''
    payload={'from':'Mahallemiz <basin@mahallemiz.net>','to':[r['email']],'reply_to':'basin@mahallemiz.net','subject':subject,'html':htmlbody,'text':plain,'headers':{'List-Unsubscribe':unsub},'tags':[{'name':'campaign','value':'belediye2026'}]}
    data=json.dumps(payload,ensure_ascii=False).encode()
    req=urllib.request.Request('https://api.resend.com/emails',data=data,method='POST',headers={'Authorization':'Bearer '+key,'Content-Type':'application/json; charset=utf-8','User-Agent':'MahallemizOutreach/1.0','Accept':'application/json'})
    status='sent'; rid=''; err=''
    try:
        with urllib.request.urlopen(req,timeout=40) as resp:
            d=json.loads(resp.read().decode()); rid=d.get('id',''); sent+=1
    except urllib.error.HTTPError as e:
        status='error'; err=e.read().decode()[:500]; failed+=1
    except Exception as e:
        status='error'; err=str(e)[:500]; failed+=1
    logw.writerow([r['email'],r['il'],r['belediye'],status,rid,err,datetime.datetime.now().isoformat(timespec='seconds')])
    logf.flush()
    if idx%25==0: print(f'{idx}/{len(official)} sent={sent} failed={failed}',flush=True)
    time.sleep(1.0)
logf.close()
print(f'DONE total={len(official)} sent={sent} failed={failed}',flush=True)
