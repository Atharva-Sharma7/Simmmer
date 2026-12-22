"""Recomputes the accuracy numbers from pred_test.parquet and daily_test.parquet, without using the
original evaluation code. Usage: python recheck_46_stations.py <derived folder>"""
import pandas as pd, numpy as np, json
import sys
P=sys.argv[1].rstrip('/\\')+'/'
p=pd.read_parquet(P+'pred_test.parquet'); d0=pd.read_parquet(P+'daily_test.parquet')
print(p.shape,p.station.nunique(),p.time.min(),p.time.max()); print(p.dtypes)
print(p.duplicated(['station','time','lead']).sum(),'dups')
def hi(t,td):
    td=np.minimum(td,t); a,b=17.625,243.04
    rh=np.clip(100*np.exp(a*td/(b+td)-a*t/(b+t)),0,100); T=t*1.8+32
    s=.5*(T+61+(T-68)*1.2+rh*.094)
    h=-42.379+2.04901523*T+10.14333127*rh-.22475541*T*rh-6.83783e-3*T*T-5.481717e-2*rh*rh+1.22874e-3*T*T*rh+8.5282e-4*T*rh*rh-1.99e-6*T*T*rh*rh
    h=np.where((rh<13)&(T>=80)&(T<=112),h-(13-rh)/4*np.sqrt(np.clip((17-abs(T-95))/17,0,None)),h)
    h=np.where((rh>85)&(T>=80)&(T<=87),h+(rh-85)/10*(87-T)/5,h)
    return (np.where((s+T)/2<80,s,h)-32)/1.8
def daily(h,cols):
    h=h[h.td.notna()].copy(); h['aft']=h.ist_hour.between(11,17).astype(int)
    for n,(a,b) in cols.items():
        h[n+'T']=h[a].astype(float); h[n+'H']=hi(h[a].astype(float).values,h[b].astype(float).values)
    g=h.groupby(['station','lead','date'])
    o=g[[n+x for n in cols for x in 'TH']].max(); o['n']=g.size(); o['a']=g.aft.sum()
    return o[(o.n>=8)&(o.a>=2)].reset_index()
C={'o':('t','td'),'m0':('f_t','f_td'),'m1':('m1_t','m1_td'),'m2':('m2_t','m2_td'),'u':('m2u_t','m2u_td')}
d=daily(p,C)
print('max diff vs stored daily', d.merge(d0,on=['station','lead','date']).pipe(lambda x:[float((x.m2H-x.m2_himax).abs().max()),float((x.oT-x.obs_tmax).abs().max()),len(x),len(d),len(d0)]))
d=d.merge(d0[['station','lead','date','p_tmax','p_himax']],on=['station','lead','date']).rename(columns={'p_tmax':'pT','p_himax':'pH'})
c=d[d.pT.notna()]
for v in 'HT':
    for L in range(1,6):
        x=c[c.lead==L]; m={k:(x[k+v]-x['o'+v]).abs().mean() for k in['m0','m1','m2','u','p']}
        print(v,L,len(x),{k:round(float(q),3) for k,q in m.items()},'cut%',round(100*(1-m['m2']/m['m0']),1))
x=c[c.lead==2]; s=x.groupby('station').apply(lambda g:pd.Series({'H':(g.m2H-g.oH).abs().mean()<(g.m0H-g.oH).abs().mean(),'T':(g.m2T-g.oT).abs().mean()<(g.m0T-g.oT).abs().mean()}),include_groups=False); print('stations better',s.sum().to_dict(),len(s))
# weeks curve on all stations
rng=np.random.default_rng(1); out=[]
ws,we=pd.Timestamp('2026-04-13'),pd.Timestamp('2026-06-30'); s0=p[p.lead==2]; s0=s0[s0.td.notna()]
for K in (0,1,2,3,4,6):
    q=s0[(s0.date>=ws)&(s0.date<=we)].copy()
    for t in('t','td'):
        q['k_'+t]=q['m2u_'+t]
        if K:
            w=s0[(s0.date>='2026-03-01')&(s0.date<pd.Timestamp('2026-03-01')+pd.Timedelta(days=7*K))]
            r=(w[t]-w['m2u_'+t]).groupby([w.station,w.ist_hour]).agg(['sum','size']); off=(r['sum']/(r['size']+10)).rename('off')
            q=q.join(off,on=['station','ist_hour']); q['k_'+t]+=q.off.fillna(0); q=q.drop(columns='off')
    e=daily(q,{**C,'k':('k_t','k_td')})
    st=e.station.unique(); row={'K':K,'n':len(e),'st':len(st)}
    ab={m:(e[m+'H']-e.oH).abs() for m in('k','m0','m1','m2')}; row.update({m:float(a.mean()) for m,a in ab.items()})
    a=pd.DataFrame({'s':e.station,'k':ab['k'],'d':ab['m0']-ab['k']}).groupby('s').agg(['sum','size'])
    W=rng.multinomial(len(a),[1/len(a)]*len(a),1000)
    kk=(W@a['k']['sum'].values)/(W@a['k']['size'].values); row['ci']=[float(z) for z in np.percentile(kk,[2.5,97.5])]
    row['kT']=float((e.kT-e.oT).abs().mean()); o=e.oH>=41;f=e.kH>=41; row['hit']=float((o&f).sum()/o.sum()); row['fa']=float((f&~o).sum()/f.sum()); f0=e.m0H>=41; row['hit0']=float((o&f0).sum()/o.sum()); row['fa0']=float((f0&~o).sum()/f0.sum())
    out.append(row); print({k:(round(v,3) if isinstance(v,float) else v) for k,v in row.items()})
json.dump(out,open('weeks46.json','w')); d.to_parquet('daily.parquet')
