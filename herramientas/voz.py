#!/usr/bin/env python3
"""Graba las frases del narrador (recursos/v_*.mp3) a partir de src/juego/frases.json.
Voz: Piper es_ES davefx (castellano). Uso: python3 herramientas/voz.py <carpeta del modelo>   (pip install "sherpa-onnx<2" numpy)"""
import sys,os,json,subprocess,glob,numpy as np,sherpa_onnx as so
D=sys.argv[1];H=os.path.dirname(os.path.abspath(__file__));O=os.path.join(H,'../recursos')
m=glob.glob(D+'/*.onnx')[0]
t=so.OfflineTts(so.OfflineTtsConfig(model=so.OfflineTtsModelConfig(vits=so.OfflineTtsVitsModelConfig(model=m,tokens=D+'/tokens.txt',data_dir=D+'/espeak-ng-data',noise_scale=.6,noise_scale_w=.75,length_scale=1.16),num_threads=2)))
F=json.load(open(os.path.join(H,'../src/juego/frases.json'),encoding='utf-8'))
for f in glob.glob(O+'/v_*.mp3'):os.remove(f)
for k,tx in F.items():
    a=t.generate(tx,sid=0,speed=1.0);x=np.array(a.samples,np.float32);r=a.sample_rate
    # un poco más grave, cuerpo en graves y eco de plaza de noche
    fl=f'asetrate={int(r*.94)},aresample=44100,highpass=f=70,equalizer=f=160:t=q:w=1:g=3,equalizer=f=3200:t=q:w=1.2:g=2,aecho=0.9:0.5:38|71|113:0.16|0.10|0.06,apad=pad_dur=0.25,loudnorm=I=-16:TP=-1.5'
    subprocess.run(['ffmpeg','-v','error','-y','-f','f32le','-ar',str(r),'-ac','1','-i','-','-af',fl,'-ar','44100','-ac','1','-b:a','64k',os.path.join(O,'v_'+k+'.mp3')],input=x.tobytes(),check=True)
print(len(F),'frases')
