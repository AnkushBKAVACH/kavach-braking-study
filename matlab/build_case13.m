function build_case13
% Generate a block model in the current directory without replacing user work.
m = 'PassengerStop80';
assert(~bdIsLoaded(m) && ~isfile([m '.slx']) && ~isfile([m '.mdl']), ...
    'Close the existing model and use an empty output directory.');
load_system('simulink');
new_system(m);
set_param(m,'Solver','FixedStepDiscrete','FixedStep','1','StopTime','1');
% This model computes the two speed bands directly, without lookup tables.
edge = 16.85*80^0.428;
high = 2.73e-7*80^3 - 4.54e-6*80^2 + 5.14e-3*80 + 0.13;
constant('Speed_kmh',120,30,70);
constant('Length_m',400,30,260);
constant('BandEdge',edge,30,150);
block('Math Operations/MinMax','Lower','Function','min','Inputs','2','Position',[180 80 235 135]);
wire('Speed_kmh','Lower',1); wire('BandEdge','Lower',2);
block('Math Operations/Product','LowSquare','Position',[285 85 335 135]);
block('Math Operations/Product','SpeedSquare','Position',[285 10 335 55]);
for port=1:2
    wire('Lower','LowSquare',port); wire('Speed_kmh','SpeedSquare',port);
end
block('Math Operations/Sum','UpperEnergy','Inputs','+-','Position',[400 15 440 65]);
wire('SpeedSquare','UpperEnergy',1); wire('LowSquare','UpperEnergy',2);
gain('LowSquare','LowMetres',1/(25.92*0.676),480,90);
gain('UpperEnergy','HighMetres',1/(25.92*high),480,15);
block('Math Operations/Sum','BrakeMetres','Inputs','++','Position',[625 45 665 100]);
wire('LowMetres','BrakeMetres',1); wire('HighMetres','BrakeMetres',2);
gain('Speed_kmh','Speed_mps',1/3.6,195,185);
gain('Length_m','Hundreds',0.01,195,260);
constant('MinLength',4,195,350);
block('Math Operations/MinMax','FloorLength','Function','max','Inputs','2','Position',[330 310 385 360]);
wire('Hundreds','FloorLength',1); wire('MinLength','FloorLength',2);
for i=1:2
    if i==1
        key='Service'; source='Hundreds'; expr='3+1.5*u+0.1*u*u';
    else
        key='Emergency'; source='FloorLength'; expr='2.30+0.17*u*u';
    end
    y=230+(i-1)*110;
    block('User-Defined Functions/Fcn',[key 'Time'],'Expr',expr,'Position',[430 y 600 y+45]);
    wire(source,[key 'Time'],1);
    block('Math Operations/Product',[key 'Delay'],'Position',[675 y 720 y+45]);
    wire('Speed_mps',[key 'Delay'],1); wire([key 'Time'],[key 'Delay'],2);
    block('Math Operations/Sum',[key 'Total'],'Inputs','++','Position',[790 y 840 y+45]);
    wire('BrakeMetres',[key 'Total'],1); wire([key 'Delay'],[key 'Total'],2);
    block('Sinks/To Workspace',[key 'Output'],'VariableName',key,'SaveFormat','Array','Position',[910 y 1050 y+45]);
    wire([key 'Total'],[key 'Output'],1);
end
for L=[400 700]
    for v=[0 70 110 120]
        set_param([m '/Speed_kmh'],'Value',num2str(v));
        set_param([m '/Length_m'],'Value',num2str(L));
        out=sim(m,'ReturnWorkspaceOutputs','on');
        [s,e]=passenger80(v,L);
        a=out.get('Service'); b=out.get('Emergency');
        assert(abs(a(end)-s)<1e-6 && abs(b(end)-e)<1e-6);
    end
end
set_param([m '/Length_m'],'Value','400');
save_system(m,[m '.slx']); open_system(m);
disp('Eight Simulink comparisons passed.');
    function block(path,key,varargin)
        add_block(['simulink/' path],[m '/' key],varargin{:});
    end
    function wire(from,to,port)
        add_line(m,[from '/1'],[to '/' num2str(port)],'autorouting','on');
    end
    function constant(key,value,x,y)
        block('Sources/Constant',key,'Value',num2str(value,17),'Position',[x y x+90 y+32]);
    end
    function gain(from,key,value,x,y)
        block('Math Operations/Gain',key,'Gain',num2str(value,17),'Position',[x y x+105 y+40]);
        wire(from,key,1);
    end
end
