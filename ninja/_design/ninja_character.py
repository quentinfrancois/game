import cairocffi as cairo, math
S=2
def new(w,h):
    s=cairo.ImageSurface(cairo.FORMAT_ARGB32,w*S,h*S);c=cairo.Context(s);c.scale(S,S);return s,c
def rgb(h):
    h=h.lstrip('#')
    if len(h)==3:h=''.join(x*2 for x in h)
    return tuple(int(h[i:i+2],16)/255 for i in (0,2,4))
def setc(c,col,a=1):r,g,b=rgb(col);c.set_source_rgba(r,g,b,a)
def lin(c,x1,y1,x2,y2,stops):
    g=cairo.LinearGradient(x1,y1,x2,y2)
    for o,col,a in stops:r,gg,b=rgb(col);g.add_color_stop_rgba(o,r,gg,b,a)
    c.set_source(g)

OUT="#0f111b"
BASE="#3a4representing"  # placeholder (unused)
HL="#555f86";MID="#39405c";SH="#262c44";DK="#191d2e"
SKIN="#f1d3ab";SKSH="#d9b483"
AMBER="#6a4426";AMBERD="#3f2714"
BL="#eaf0f8";BLM="#a9b7d0";GOLD="#caa43a";WOOD="#7a5230";WOODD="#4e3420"
RED="#c62436";REDD="#8c1726";RIM="#6f9bd6"

def seg(c,ax,ay,aw,bx,by,bw,light,mid,dark,bulge=0.14):
    dx,dy=bx-ax,by-ay;L=math.hypot(dx,dy) or 1;nx,ny=-dy/L,dx/L;ux,uy=dx/L,dy/L
    a1=(ax+nx*aw/2,ay+ny*aw/2);a2=(ax-nx*aw/2,ay-ny*aw/2)
    b1=(bx+nx*bw/2,by+ny*bw/2);b2=(bx-nx*bw/2,by-ny*bw/2)
    mb=bulge*L
    c1a=(ax+ux*L*0.33+nx*(aw/2+mb)*0.6, ay+uy*L*0.33+ny*(aw/2+mb)*0.6)
    c1b=(ax+ux*L*0.66+nx*(bw/2+mb)*0.6, ay+uy*L*0.66+ny*(bw/2+mb)*0.6)
    c2a=(ax+ux*L*0.66-nx*(bw/2+mb)*0.6, ay+uy*L*0.66-ny*(bw/2+mb)*0.6)
    c2b=(ax+ux*L*0.33-nx*(aw/2+mb)*0.6, ay+uy*L*0.33-ny*(aw/2+mb)*0.6)
    def path():
        c.new_sub_path();c.move_to(*a1);c.curve_to(c1a[0],c1a[1],c1b[0],c1b[1],*b1)
        c.arc(bx,by,bw/2,math.atan2(b1[1]-by,b1[0]-bx),math.atan2(b2[1]-by,b2[0]-bx))
        c.curve_to(c2a[0],c2a[1],c2b[0],c2b[1],*a2)
        c.arc(ax,ay,aw/2,math.atan2(a2[1]-ay,a2[0]-ax),math.atan2(a1[1]-ay,a1[0]-ax))
        c.close_path()
    setc(c,OUT);c.set_line_width(3);path();c.stroke()
    path();lin(c,ax+nx*aw/2,ay+ny*aw/2,ax-nx*aw/2,ay-ny*aw/2,[(0,light,1),(0.5,mid,1),(1,dark,1)]);c.fill()

def ell(c,x,y,rx,ry,col,a=1):
    c.save();c.translate(x,y);c.scale(rx,ry);setc(c,col,a);c.arc(0,0,1,0,2*math.pi);c.fill();c.restore()

def katana(c,hx,hy,ang,ln=80):
    c.save();c.translate(hx,hy);c.rotate(ang)
    setc(c,OUT);c.set_line_cap(cairo.LINE_CAP_ROUND);c.set_line_width(10);c.move_to(-15,0);c.line_to(3,0);c.stroke()
    setc(c,WOOD);c.set_line_width(6.5);c.move_to(-15,0);c.line_to(3,0);c.stroke()
    setc(c,WOODD);c.set_line_width(1.4)
    for t in range(4):
        px=-13+t*4.2;c.move_to(px,-3);c.line_to(px+2.4,3);c.stroke()
    ell(c,4,0,3.4,7,OUT);ell(c,4,0,2.2,5.6,GOLD)   # tsuba
    setc(c,OUT);c.set_line_width(10);c.move_to(7,0);c.line_to(ln,-6);c.stroke()
    lin(c,7,-5,ln,3,[(0,"#ffffff",1),(0.4,BL,1),(1,BLM,1)]);c.set_line_width(7);c.move_to(7,0);c.line_to(ln,-6);c.stroke()
    setc(c,"#fff",0.9);c.set_line_width(1.5);c.move_to(10,-2);c.line_to(ln-5,-7);c.stroke()
    setc(c,OUT);c.move_to(ln-7,-9);c.line_to(ln+7,-6);c.line_to(ln-6,-1);c.close_path();c.fill()
    setc(c,BL);c.move_to(ln-7,-7);c.line_to(ln+4,-6);c.line_to(ln-6,-2);c.close_path();c.fill()
    c.restore()

def ninja(c,cx,fy,facing=1):
    c.save();c.translate(cx,fy);c.scale(facing,1)
    ell(c,4,6,52,13,"#000",0.33)
    # katana arrière levé haut (derrière tout)
    katana(c,-34,-156,-2.45,74)
    # écharpe
    for off,wd,col in ((0,11,REDD),(2,7,RED)):
        setc(c,col);c.set_line_cap(cairo.LINE_CAP_ROUND);c.set_line_width(wd)
        c.move_to(-6,-120+off);c.curve_to(-42,-128,-66,-100,-86,-112);c.stroke()
        c.move_to(-6,-115+off);c.curve_to(-34,-104,-50,-88,-68,-90);c.stroke()
    # ----- jambes : hakama bouffant, large crouch -----
    # arrière
    seg(c,-8,-74,30,-46,-44,34,HL,MID,SH,0.22)   # cuisse ample
    seg(c,-46,-44,30,-54,-4,15,MID,SH,DK,0.10)   # mollet resserré
    setc(c,OUT);c.move_to(-72,-6);c.line_to(-48,-6);c.line_to(-50,4);c.line_to(-74,4);c.close_path();c.fill()
    lin(c,-74,-6,-74,4,[(0,MID,1),(1,DK,1)]);c.move_to(-71,-5);c.line_to(-49,-5);c.line_to(-51,3);c.line_to(-73,3);c.close_path();c.fill()
    # bandage mollet arrière
    setc(c,DK);c.set_line_width(2);
    for yy in (-30,-22,-14):c.move_to(-58,yy);c.line_to(-48,yy-2);c.stroke()
    # avant
    seg(c,8,-74,32,46,-44,36,HL,MID,SH,0.22)
    seg(c,46,-44,32,40,-4,16,MID,SH,DK,0.10)
    setc(c,OUT);c.move_to(18,-6);c.line_to(50,-6);c.line_to(48,5);c.line_to(16,5);c.close_path();c.fill()
    lin(c,16,-6,16,5,[(0,HL,1),(1,SH,1)]);c.move_to(19,-5);c.line_to(49,-5);c.line_to(47,4);c.line_to(17,4);c.close_path();c.fill()
    setc(c,DK);c.move_to(34,-4);c.line_to(39,-4);c.line_to(36,4);c.close_path();c.fill()
    setc(c,SH);c.set_line_width(2)
    for yy in (-30,-22,-14):c.move_to(36,yy);c.line_to(48,yy-2);c.stroke()
    # ----- torse : veste croisée -----
    setc(c,OUT)
    c.new_sub_path();c.move_to(-24,-74);c.curve_to(-30,-96,-26,-116,-16,-128)
    c.curve_to(-4,-136,10,-136,22,-126);c.curve_to(30,-114,30,-92,24,-74)
    c.curve_to(12,-66,-12,-66,-24,-74);c.close_path()
    c.set_line_width(3);c.stroke_preserve()
    g=cairo.RadialGradient(-8,-104,5,2,-96,48);g.add_color_stop_rgba(0,*rgb(HL),1);g.add_color_stop_rgba(0.6,*rgb(MID),1);g.add_color_stop_rgba(1,*rgb(SH),1);c.set_source(g);c.fill()
    # revers croisés
    setc(c,DK);c.move_to(-14,-126);c.line_to(4,-80);c.line_to(-16,-78);c.close_path();c.fill()
    setc(c,SH);c.move_to(20,-124);c.line_to(4,-80);c.line_to(22,-82);c.close_path();c.fill()
    setc(c,DK);c.set_line_width(2);c.move_to(4,-80);c.line_to(2,-70);c.stroke()
    # ceinture (obi) + liseré rouge
    c.save();c.translate(0,-76);c.rotate(0.05)
    setc(c,OUT);c.new_sub_path();c.move_to(-24,-8);c.curve_to(0,-3,0,-3,24,-9);c.curve_to(26,0,26,5,23,11);c.curve_to(0,16,0,16,-23,10);c.curve_to(-26,4,-26,-2,-24,-8);c.close_path();c.fill()
    lin(c,0,-9,0,13,[(0,SH,1),(1,DK,1)]);c.new_sub_path();c.move_to(-22,-6);c.curve_to(0,-1,0,-1,22,-7);c.curve_to(23,0,23,4,21,9);c.curve_to(0,14,0,14,-21,8);c.curve_to(-23,3,-23,-1,-22,-6);c.close_path();c.fill()
    setc(c,RED);c.set_line_cap(cairo.LINE_CAP_ROUND);c.set_line_width(5);c.move_to(-19,1);c.curve_to(0,5,0,5,19,-1);c.stroke();setc(c,REDD);c.set_line_width(2);c.move_to(-19,3);c.curve_to(0,7,0,7,19,1);c.stroke()
    setc(c,DK);c.set_line_width(2);c.move_to(-20,1);c.curve_to(0,6,0,6,20,0);c.stroke()
    c.restore()
    # ----- bras : manches larges -----
    # arrière levé (tient katana haut)
    seg(c,-14,-116,24,-28,-140,20,MID,SH,DK,0.2)
    seg(c,-28,-140,16,-34,-156,12,SH,DK,DK,0.1)
    ell(c,-34,-156,6.5,6.5,OUT);ell(c,-34,-156,4.8,4.8,SKIN)
    # avant tendu (manche large qui pend)
    seg(c,14,-114,26,44,-106,22,HL,MID,SH,0.22)
    seg(c,44,-106,18,68,-100,13,MID,SH,DK,0.12)
    ell(c,68,-100,6.5,6.5,OUT);ell(c,68,-100,4.8,4.8,SKIN)
    katana(c,68,-100,-0.12,84)
    # ----- tête chibi (grosse, mignonne) -----
    c.save();c.translate(5,-142);c.rotate(0.08)
    # capuche
    setc(c,OUT);c.arc(0,0,31,0,2*math.pi);c.fill()
    g=cairo.RadialGradient(-9,-10,4,0,0,36);g.add_color_stop_rgba(0,*rgb(HL),1);g.add_color_stop_rgba(0.6,*rgb(MID),1);g.add_color_stop_rgba(1,*rgb(SH),1);c.set_source(g);c.arc(0,0,29,0,2*math.pi);c.fill()
    # pans du capuchon derrière
    setc(c,SH);c.set_line_cap(cairo.LINE_CAP_ROUND);c.set_line_width(9);c.move_to(-24,-6);c.curve_to(-38,-4,-46,4,-56,-2);c.stroke()
    setc(c,DK);c.set_line_width(8);c.move_to(-24,2);c.curve_to(-36,7,-44,14,-54,12);c.stroke()
    # grande bande de peau autour des yeux
    setc(c,OUT);c.save();c.translate(1,-2);c.scale(1,0.74);c.arc(0,0,25,0,2*math.pi);c.fill();c.restore()
    setc(c,SKIN);c.save();c.translate(1,-2);c.scale(1,0.68);c.arc(0,0,23,0,2*math.pi);c.fill();c.restore()
    setc(c,SKSH,0.4);c.save();c.translate(1,4);c.scale(1,0.4);c.arc(0,0,23,0,math.pi);c.fill();c.restore()
    # joues roses
    setc(c,"#ff8a7a",0.45);ell(c,15,6,5,3.4,"#ff8a7a",0.45);ell(c,-13,7,4.6,3.2,"#ff8a7a",0.45)
    # GRANDS yeux ronds et brillants
    def eye(ex,ey,sc):
        setc(c,OUT);c.arc(ex,ey,9.4*sc,0,2*math.pi);c.fill()
        setc(c,"#fff");c.arc(ex,ey,8.2*sc,0,2*math.pi);c.fill()
        setc(c,AMBER);c.arc(ex+0.8*sc,ey+1.2*sc,6.0*sc,0,2*math.pi);c.fill()
        setc(c,AMBERD);c.arc(ex+1.2*sc,ey+1.8*sc,4.2*sc,0,2*math.pi);c.fill()
        setc(c,"#2a1708");c.arc(ex+1.2*sc,ey+1.8*sc,2.6*sc,0,2*math.pi);c.fill()
        setc(c,"#fff");c.arc(ex-1.6*sc,ey-2.2*sc,2.6*sc,0,2*math.pi);c.fill()
        setc(c,"#fff",0.9);c.arc(ex+3*sc,ey+3.4*sc,1.2*sc,0,2*math.pi);c.fill()
    eye(10,-3,1.0);eye(-11,-2,0.92)
    # sourcils doux mais déterminés
    setc(c,"#3a2415");c.set_line_width(3);c.set_line_cap(cairo.LINE_CAP_ROUND)
    c.move_to(3,-14);c.line_to(18,-11);c.stroke();c.move_to(-4,-13);c.line_to(-18,-12);c.stroke()
    # masque de tissu sous les yeux
    setc(c,OUT);c.new_sub_path();c.move_to(-24,8);c.curve_to(0,15,0,15,24,7);c.curve_to(22,26,-22,26,-24,8);c.close_path();c.fill()
    lin(c,0,8,0,26,[(0,MID,1),(1,SH,1)]);c.new_sub_path();c.move_to(-22,9);c.curve_to(0,15,0,15,22,8);c.curve_to(20,23,-20,23,-22,9);c.close_path();c.fill()
    setc(c,DK);c.set_line_width(1.6);c.move_to(0,14);c.line_to(0,21);c.stroke()
    # rim light
    setc(c,RIM,0.5);c.set_line_width(2.4);c.arc(0,0,29,math.pi*0.72,math.pi*1.12);c.stroke()
    c.restore()
    c.restore()

W,Hh=470,470
s2,c=new(W,Hh)
g=cairo.LinearGradient(0,0,0,Hh);g.add_color_stop_rgb(0,*rgb("#2a2436"));g.add_color_stop_rgb(1,*rgb("#15121d"));c.set_source(g);c.rectangle(0,0,W,Hh);c.fill()
setc(c,"#3a2e24");c.rectangle(0,408,W,62);c.fill()
rg=cairo.RadialGradient(235,120,10,235,210,290);rg.add_color_stop_rgba(0,1,0.92,0.68,0.26);rg.add_color_stop_rgba(1,1,0.9,0.6,0);c.set_source(rg);c.arc(235,210,290,0,2*math.pi);c.fill()
ninja(c,235,402,1)
s2.write_to_png("preview_ninja4.png")
print("ok")
