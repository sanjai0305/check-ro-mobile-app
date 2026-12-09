import React, { useEffect, useMemo, useState } from 'react';
import {
  Alert, KeyboardAvoidingView, Platform, SafeAreaView, ScrollView,
  StatusBar, StyleSheet, Text, TextInput, TouchableOpacity, View
} from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { Ionicons } from '@expo/vector-icons';

const STORAGE_KEY = 'check-ro-products-v1';
const C = {
  bg: '#F4F7FC', white: '#FFFFFF', blue: '#1769E8', ink: '#152238',
  muted: '#718096', border: '#E4EAF3', green: '#168346', greenBg: '#E7F7ED',
  amber: '#A96808', amberBg: '#FFF4DB', blueBg: '#EAF2FF'
};
const SWATCH = {
  black:'#20242B', white:'#FFFFFF', blue:'#2475E8', grey:'#AEB6C2',
  gray:'#AEB6C2', silver:'#C8CED7', red:'#DB4B4B', green:'#3D9B68',
  yellow:'#E7BD42', gold:'#CBA24B', purple:'#9270D8', pink:'#E58EAF',
  orange:'#E58A3A', brown:'#8D6749'
};
const colorFor = name => SWATCH[name.trim().toLowerCase()] || '#D6DEEA';

function Header({title, subtitle, back, onBack}) {
  return <View style={s.header}>
    {back ? <TouchableOpacity onPress={onBack} style={s.back}><Ionicons name="arrow-back" size={22} color={C.ink}/></TouchableOpacity> : null}
    <View style={s.brandIcon}><Ionicons name="water" size={22} color="#fff"/></View>
    <View style={{flex:1}}><Text style={s.brandTitle}>{title}</Text><Text style={s.brandSub}>{subtitle}</Text></View>
    <View style={s.online}><View style={s.dot}/><Text style={s.onlineText}>On device</Text></View>
  </View>;
}

function Stat({label,value,tone,icon}) {
  const bg = tone==='green' ? C.greenBg : tone==='amber' ? C.amberBg : C.blueBg;
  const color = tone==='green' ? C.green : tone==='amber' ? C.amber : C.blue;
  return <View style={s.stat}>
    <View style={[s.statIcon,{backgroundColor:bg}]}><Ionicons name={icon} size={19} color={color}/></View>
    <Text style={s.statValue}>{value}</Text><Text style={s.statLabel}>{label}</Text>
  </View>;
}

function Swatches({colors}) {
  return <View style={s.swatches}>{colors.map((name,i)=><View key={name+i} style={s.swatchItem}>
    <View style={[s.swatch,{backgroundColor:colorFor(name),borderColor:name.toLowerCase()==='white'?'#CAD3DF':'#E4EAF3'}]}/>
    <Text style={s.swatchText}>{name}</Text>
  </View>)}</View>;
}

function ProductCard({item,onToggle,onDelete}) {
  return <View style={s.product}>
    <TouchableOpacity accessibilityRole="checkbox" accessibilityState={{checked:item.checked}} onPress={()=>onToggle(item.id)} style={[s.checkbox,item.checked&&s.checkedBox]}>
      {item.checked?<Ionicons name="checkmark" size={18} color="#fff"/>:null}
    </TouchableOpacity>
    <View style={{flex:1}}>
      <View style={s.productTitleRow}>
        <Text style={[s.productName,item.checked&&s.productDone]}>{item.name}</Text>
        <TouchableOpacity onPress={()=>onDelete(item)} hitSlop={10}><Ionicons name="ellipsis-vertical" size={19} color={C.muted}/></TouchableOpacity>
      </View>
      <Text style={s.eyebrow}>COLOURS</Text>
      <Swatches colors={item.colors}/>
      {item.description ? <Text style={s.description}>{item.description}</Text> : null}
      <View style={s.productFooter}>
        <View style={[s.pill,item.checked?s.pillGreen:s.pillAmber]}>
          <Ionicons name={item.checked?'checkmark-circle':'time-outline'} size={14} color={item.checked?C.green:C.amber}/>
          <Text style={{fontSize:11,fontWeight:'800',color:item.checked?C.green:C.amber}}>{item.checked?'Checked':'Pending'}</Text>
        </View>
        <Text style={s.tapHint}>Tap box to update</Text>
      </View>
    </View>
  </View>;
}

function AddScreen({onSave,onCancel}) {
  const [name,setName]=useState('');
  const [colorText,setColorText]=useState('');
  const [description,setDescription]=useState('');
  const [error,setError]=useState('');
  const colors=colorText.split(',').map(x=>x.trim()).filter(Boolean);
  const submit=()=>{
    if(!name.trim()) return setError('Please enter a product name.');
    if(!colors.length) return setError('Please enter at least one colour.');
    onSave({name:name.trim(),colors,description:description.trim()});
  };
  return <KeyboardAvoidingView style={{flex:1}} behavior={Platform.OS==='ios'?'padding':undefined}>
    <ScrollView contentContainerStyle={s.formWrap} keyboardShouldPersistTaps="handled">
      <TouchableOpacity onPress={onCancel} style={s.backLink}><Ionicons name="arrow-back" size={19} color={C.ink}/><Text style={s.backText}>Back to checklist</Text></TouchableOpacity>
      <View style={s.formIcon}><Ionicons name="add-circle-outline" size={28} color={C.blue}/></View>
      <Text style={s.formTitle}>Add new product</Text>
      <Text style={s.formSub}>Enter the product details for inspection.</Text>
      <View style={s.formCard}>
        <Text style={s.label}>Product name <Text style={{color:'#D84B4B'}}>*</Text></Text>
        <TextInput value={name} onChangeText={v=>{setName(v);setError('')}} placeholder="e.g. RO-Plus 10L" placeholderTextColor="#9AA6B7" style={s.input} maxLength={80}/>
        <Text style={[s.label,{marginTop:20}]}>Colours <Text style={{color:'#D84B4B'}}>*</Text></Text>
        <TextInput value={colorText} onChangeText={v=>{setColorText(v);setError('')}} placeholder="e.g. White, Blue, Black" placeholderTextColor="#9AA6B7" style={s.input} maxLength={120}/>
        <Text style={s.helper}>Separate multiple colours with commas.</Text>
        {colors.length>0?<Swatches colors={colors}/>:null}
        <View style={s.optionalRow}><Text style={s.label}>Description</Text><Text style={s.optional}>OPTIONAL</Text></View>
        <TextInput value={description} onChangeText={setDescription} placeholder="Add product details if needed..." placeholderTextColor="#9AA6B7" style={[s.input,s.textArea]} multiline textAlignVertical="top" maxLength={240}/>
        <Text style={s.counter}>{description.length}/240</Text>
        {error?<Text style={s.error}>{error}</Text>:null}
        <TouchableOpacity style={s.primary} onPress={submit}><Ionicons name="checkmark-circle-outline" size={20} color="#fff"/><Text style={s.primaryText}>Create product</Text></TouchableOpacity>
      </View>
    </ScrollView>
  </KeyboardAvoidingView>;
}

function Home({products,onAdd,onToggle,onDelete}) {
  const [search,setSearch]=useState('');
  const [filter,setFilter]=useState('All');
  const checked=products.filter(p=>p.checked).length;
  const shown=useMemo(()=>products.filter(p=>{
    const q=search.trim().toLowerCase();
    const match=!q||p.name.toLowerCase().includes(q)||p.colors.join(' ').toLowerCase().includes(q)||p.description.toLowerCase().includes(q);
    const status=filter==='All'||(filter==='Checked'?p.checked:!p.checked);
    return match&&status;
  }),[products,search,filter]);
  return <ScrollView contentContainerStyle={s.content} keyboardShouldPersistTaps="handled">
    <View style={s.hero}><View style={s.heroIcon}><Ionicons name="scan-outline" size={25} color="#fff"/></View><View style={{flex:1}}><Text style={s.heroTitle}>Check RO</Text><Text style={s.heroSub}>Product inspection checklist</Text></View><Ionicons name="shield-checkmark-outline" size={23} color="#fff"/></View>
    <View style={s.statsRow}>
      <Stat label="Total" value={products.length} tone="blue" icon="cube-outline"/>
      <Stat label="Checked" value={checked} tone="green" icon="checkmark-circle"/>
      <Stat label="Pending" value={products.length-checked} tone="amber" icon="time-outline"/>
    </View>
    <TouchableOpacity style={s.addBanner} onPress={onAdd}>
      <View style={s.addCircle}><Ionicons name="add" size={25} color="#fff"/></View>
      <View style={{flex:1}}><Text style={s.addTitle}>Add New Product</Text><Text style={s.addSub}>Enter product name and colours</Text></View>
      <Ionicons name="chevron-forward" size={21} color={C.blue}/>
    </TouchableOpacity>
    <View style={s.sectionHeading}><Text style={s.sectionTitle}>Product checklist</Text><Text style={s.sectionSub}>{products.length} product{products.length===1?'':'s'} in your list</Text></View>
    <View style={s.search}><Ionicons name="search-outline" size={19} color={C.muted}/><TextInput value={search} onChangeText={setSearch} placeholder="Search product or colour..." placeholderTextColor="#9AA6B7" style={s.searchInput}/>{search?<TouchableOpacity onPress={()=>setSearch('')}><Ionicons name="close-circle" size={18} color={C.muted}/></TouchableOpacity>:null}</View>
    <View style={s.filters}>{['All','Pending','Checked'].map(x=><TouchableOpacity key={x} onPress={()=>setFilter(x)} style={[s.filter,filter===x&&s.filterActive]}><Text style={[s.filterText,filter===x&&s.filterTextActive]}>{x}</Text></TouchableOpacity>)}</View>
    {shown.length?shown.map(item=><ProductCard key={item.id} item={item} onToggle={onToggle} onDelete={onDelete}/>):<View style={s.empty}><View style={s.emptyIcon}><Ionicons name="clipboard-outline" size={34} color={C.blue}/></View><Text style={s.emptyTitle}>{products.length?'No matching products':'No products yet'}</Text><Text style={s.emptySub}>{products.length?'Try another search or filter.':'Add your first RO machine to start tracking its colours and inspection status.'}</Text>{!products.length?<TouchableOpacity style={s.primarySmall} onPress={onAdd}><Ionicons name="add" size={19} color="#fff"/><Text style={s.primaryText}>Add first product</Text></TouchableOpacity>:null}</View>}
  </ScrollView>;
}

function Reports({products}) {
  const checked=products.filter(p=>p.checked).length;
  const pending=products.length-checked;
  const percent=products.length?Math.round(checked/products.length*100):0;
  return <ScrollView contentContainerStyle={s.content}>
    <Text style={s.sectionTitle}>Inspection report</Text><Text style={s.sectionSub}>A quick view of your product checklist</Text>
    <View style={s.reportCard}><Text style={s.reportEyebrow}>OVERALL COMPLETION</Text><Text style={s.reportPercent}>{percent}%</Text><View style={s.track}><View style={[s.fill,{width:percent+'%'}]}/></View><Text style={s.reportCaption}>{checked} of {products.length} products checked</Text></View>
    <View style={s.reportStats}><Stat label="Total" value={products.length} tone="blue" icon="cube-outline"/><Stat label="Checked" value={checked} tone="green" icon="checkmark-circle"/><Stat label="Pending" value={pending} tone="amber" icon="time-outline"/></View>
  </ScrollView>;
}

function Settings({onClear}) {
  return <ScrollView contentContainerStyle={s.content}><Text style={s.sectionTitle}>Settings</Text><Text style={s.sectionSub}>App and data preferences</Text>
    <View style={s.settingCard}><View style={s.settingIcon}><Ionicons name="phone-portrait-outline" size={21} color={C.blue}/></View><View style={{flex:1}}><Text style={s.addTitle}>Local device storage</Text><Text style={s.settingDesc}>Your checklist is saved on this device.</Text></View><Ionicons name="checkmark-circle" size={21} color={C.green}/></View>
    <TouchableOpacity style={s.clearCard} onPress={onClear}><Ionicons name="trash-outline" size={22} color="#C04444"/><View style={{flex:1}}><Text style={{fontWeight:'800',color:'#B63D3D'}}>Clear all products</Text><Text style={s.settingDesc}>Permanently remove saved entries.</Text></View><Ionicons name="chevron-forward" size={19} color="#C04444"/></TouchableOpacity>
    <Text style={s.version}>Check RO · Version 1.0.0</Text>
  </ScrollView>;
}

export default function App() {
  const [products,setProducts]=useState([]);
  const [tab,setTab]=useState('home');
  const [ready,setReady]=useState(false);
  useEffect(()=>{let alive=true;(async()=>{try{const raw=await AsyncStorage.getItem(STORAGE_KEY);if(raw&&alive){const parsed=JSON.parse(raw);if(Array.isArray(parsed))setProducts(parsed);}}catch(e){Alert.alert('Storage issue','Could not load saved products.');}finally{if(alive)setReady(true);}})();return()=>{alive=false;};},[]);
  useEffect(()=>{if(ready)AsyncStorage.setItem(STORAGE_KEY,JSON.stringify(products)).catch(()=>Alert.alert('Save issue','Could not save your latest changes.'));},[products,ready]);
  const addProduct=data=>{setProducts(current=>[{id:String(Date.now()),...data,checked:false},...current]);setTab('home');};
  const toggle=id=>setProducts(current=>current.map(p=>p.id===id?{...p,checked:!p.checked}:p));
  const remove=item=>Alert.alert('Delete product?', 'Remove '+item.name+' from your checklist?',[{text:'Cancel',style:'cancel'},{text:'Delete',style:'destructive',onPress:()=>setProducts(curr=>curr.filter(p=>p.id!==item.id))}]);
  const clear=()=>products.length?Alert.alert('Clear all products?','This removes every saved product from this device.',[{text:'Cancel',style:'cancel'},{text:'Clear all',style:'destructive',onPress:()=>setProducts([])}]):Alert.alert('No products','Your checklist is already empty.');
  const tabs=[{key:'home',label:'Home',icon:'home-outline',active:'home'},{key:'add',label:'Add product',icon:'add-circle-outline',active:'add-circle'},{key:'reports',label:'Reports',icon:'bar-chart-outline',active:'bar-chart'},{key:'settings',label:'Settings',icon:'settings-outline',active:'settings'}];
  return <SafeAreaView style={s.safe}><StatusBar barStyle="dark-content" backgroundColor={C.bg}/>
    <Header title="CHECK RO" subtitle="Product inspection" back={tab==='add'} onBack={()=>setTab('home')}/>
    <View style={{flex:1}}>{!ready?<View style={s.loading}><Text style={s.loadingText}>Loading checklist...</Text></View>:tab==='home'?<Home products={products} onAdd={()=>setTab('add')} onToggle={toggle} onDelete={remove}/>:tab==='add'?<AddScreen onSave={addProduct} onCancel={()=>setTab('home')}/>:tab==='reports'?<Reports products={products}/>:<Settings onClear={clear}/>}</View>
    <View style={s.bottom}>{tabs.map(t=>{const active=tab===t.key;return <TouchableOpacity key={t.key} onPress={()=>setTab(t.key)} style={s.nav}><View style={[s.navIcon,active&&s.navIconActive]}><Ionicons name={active?t.active:t.icon} size={21} color={active?C.blue:'#7B8798'}/></View><Text style={[s.navLabel,active&&s.navLabelActive]}>{t.label}</Text></TouchableOpacity>})}</View>
  </SafeAreaView>;
}

const s=StyleSheet.create({
  safe:{flex:1,backgroundColor:C.bg},header:{height:62,paddingHorizontal:18,flexDirection:'row',alignItems:'center',gap:10},back:{paddingRight:1},brandIcon:{width:36,height:36,borderRadius:12,backgroundColor:C.blue,alignItems:'center',justifyContent:'center'},brandTitle:{fontSize:14,fontWeight:'900',letterSpacing:1,color:C.ink},brandSub:{fontSize:10,color:C.muted,marginTop:2},online:{flexDirection:'row',alignItems:'center',gap:5,backgroundColor:'#EAF7EF',borderRadius:20,paddingHorizontal:9,paddingVertical:6},dot:{width:6,height:6,borderRadius:3,backgroundColor:'#239B5C'},onlineText:{fontSize:10,fontWeight:'700',color:'#26764C'},content:{paddingHorizontal:16,paddingTop:7,paddingBottom:24},hero:{backgroundColor:C.blue,borderRadius:20,padding:17,flexDirection:'row',alignItems:'center',gap:12,marginBottom:14},heroIcon:{width:46,height:46,borderRadius:15,backgroundColor:'rgba(255,255,255,0.18)',alignItems:'center',justifyContent:'center'},heroTitle:{fontSize:22,fontWeight:'900',color:'#fff'},heroSub:{fontSize:11,color:'#DCEAFF',marginTop:3},statsRow:{flexDirection:'row',gap:8,marginBottom:13},stat:{flex:1,backgroundColor:'#fff',borderWidth:1,borderColor:C.border,borderRadius:16,padding:11,minHeight:103},statIcon:{width:31,height:31,borderRadius:11,alignItems:'center',justifyContent:'center',marginBottom:6},statValue:{fontSize:21,fontWeight:'900',color:C.ink},statLabel:{fontSize:10,fontWeight:'700',color:C.muted,marginTop:1},addBanner:{flexDirection:'row',alignItems:'center',gap:11,padding:13,backgroundColor:'#fff',borderRadius:17,borderWidth:1,borderColor:'#DCE8FA',marginBottom:20},addCircle:{width:42,height:42,borderRadius:14,backgroundColor:C.blue,alignItems:'center',justifyContent:'center'},addTitle:{fontSize:14,fontWeight:'800',color:C.ink},addSub:{fontSize:10,color:C.muted,marginTop:3},sectionHeading:{marginBottom:11},sectionTitle:{fontSize:19,fontWeight:'900',color:C.ink},sectionSub:{fontSize:11,color:C.muted,marginTop:3,marginBottom:12},search:{height:46,backgroundColor:'#fff',borderColor:C.border,borderWidth:1,borderRadius:13,paddingHorizontal:12,flexDirection:'row',alignItems:'center',gap:8,marginBottom:10},searchInput:{flex:1,fontSize:12,color:C.ink,paddingVertical:0},filters:{flexDirection:'row',gap:8,marginBottom:12},filter:{backgroundColor:'#E9EEF6',paddingVertical:8,paddingHorizontal:14,borderRadius:20},filterActive:{backgroundColor:C.blue},filterText:{fontSize:11,fontWeight:'700',color:'#66758A'},filterTextActive:{color:'#fff'},product:{flexDirection:'row',gap:11,padding:13,backgroundColor:'#fff',borderRadius:17,borderWidth:1,borderColor:C.border,marginBottom:9},checkbox:{width:25,height:25,borderRadius:8,borderWidth:1.7,borderColor:'#A6B2C2',alignItems:'center',justifyContent:'center',marginTop:2},checkedBox:{backgroundColor:C.green,borderColor:C.green},productTitleRow:{flexDirection:'row',alignItems:'flex-start',gap:5},productName:{flex:1,fontSize:14,fontWeight:'900',color:C.ink},productDone:{color:C.muted},eyebrow:{fontSize:9,fontWeight:'900',letterSpacing:0.8,color:'#8491A3',marginTop:7,marginBottom:5},swatches:{flexDirection:'row',flexWrap:'wrap',gap:9,marginTop:5},swatchItem:{flexDirection:'row',alignItems:'center',gap:4},swatch:{width:14,height:14,borderRadius:7,borderWidth:1},swatchText:{fontSize:10,color:'#536176'},description:{fontSize:11,color:'#66758A',lineHeight:16,marginTop:7},productFooter:{flexDirection:'row',alignItems:'center',justifyContent:'space-between',marginTop:9},pill:{flexDirection:'row',alignItems:'center',gap:4,paddingVertical:5,paddingHorizontal:8,borderRadius:20},pillGreen:{backgroundColor:C.greenBg},pillAmber:{backgroundColor:C.amberBg},tapHint:{fontSize:9,color:'#9AA6B7'},empty:{alignItems:'center',backgroundColor:'#fff',borderWidth:1,borderColor:C.border,borderRadius:19,padding:25},emptyIcon:{width:65,height:65,borderRadius:21,backgroundColor:C.blueBg,alignItems:'center',justifyContent:'center',marginBottom:12},emptyTitle:{fontSize:16,fontWeight:'900',color:C.ink},emptySub:{fontSize:11,color:C.muted,textAlign:'center',lineHeight:17,marginTop:6,marginBottom:15},primarySmall:{flexDirection:'row',alignItems:'center',gap:7,backgroundColor:C.blue,paddingHorizontal:15,paddingVertical:10,borderRadius:12},formWrap:{padding:17,paddingBottom:30},backLink:{flexDirection:'row',alignItems:'center',gap:7,marginBottom:18},backText:{fontSize:12,fontWeight:'700',color:C.ink},formIcon:{width:51,height:51,borderRadius:16,backgroundColor:C.blueBg,alignItems:'center',justifyContent:'center',marginBottom:12},formTitle:{fontSize:24,fontWeight:'900',color:C.ink},formSub:{fontSize:11,color:C.muted,marginTop:4,marginBottom:17},formCard:{backgroundColor:'#fff',borderRadius:19,borderWidth:1,borderColor:C.border,padding:16},label:{fontSize:12,fontWeight:'800',color:C.ink,marginBottom:8},input:{minHeight:47,borderRadius:11,borderWidth:1,borderColor:'#DCE4EF',paddingHorizontal:12,color:C.ink,fontSize:12,backgroundColor:'#FCFDFF'},helper:{fontSize:10,color:'#8A97A8',marginTop:6},optionalRow:{flexDirection:'row',justifyContent:'space-between',alignItems:'center',marginTop:20},optional:{fontSize:9,fontWeight:'800',color:'#8491A3',marginBottom:8},textArea:{height:100,paddingTop:11},counter:{fontSize:10,color:'#9AA6B7',textAlign:'right',marginTop:5},error:{fontSize:11,color:'#C04444',marginTop:9,fontWeight:'700'},primary:{height:49,backgroundColor:C.blue,borderRadius:12,marginTop:16,flexDirection:'row',alignItems:'center',justifyContent:'center',gap:8},primaryText:{fontSize:13,fontWeight:'900',color:'#fff'},reportCard:{backgroundColor:C.blue,borderRadius:19,padding:20,marginTop:5},reportEyebrow:{fontSize:10,fontWeight:'900',letterSpacing:1,color:'#DCEAFF'},reportPercent:{fontSize:42,fontWeight:'900',color:'#fff',marginTop:7},track:{height:9,backgroundColor:'rgba(255,255,255,0.23)',borderRadius:9,overflow:'hidden',marginTop:10},fill:{height:9,backgroundColor:'#fff',borderRadius:9},reportCaption:{fontSize:11,color:'#E3EEFF',marginTop:10},reportStats:{flexDirection:'row',gap:8,marginTop:14},settingCard:{flexDirection:'row',alignItems:'center',gap:11,backgroundColor:'#fff',padding:14,borderRadius:16,borderWidth:1,borderColor:C.border,marginTop:12},settingIcon:{width:40,height:40,borderRadius:12,backgroundColor:C.blueBg,alignItems:'center',justifyContent:'center'},settingDesc:{fontSize:10,color:C.muted,marginTop:3},clearCard:{flexDirection:'row',alignItems:'center',gap:11,backgroundColor:'#fff',padding:14,borderRadius:16,borderWidth:1,borderColor:'#F1DCDC',marginTop:10},version:{fontSize:10,color:'#9AA6B7',textAlign:'center',marginTop:28},bottom:{minHeight:64,paddingBottom:Platform.OS==='android'?5:0,backgroundColor:'#fff',borderTopWidth:1,borderTopColor:C.border,flexDirection:'row',alignItems:'center',justifyContent:'space-around'},nav:{flex:1,alignItems:'center',justifyContent:'center',paddingTop:5,gap:2},navIcon:{width:36,height:29,borderRadius:10,alignItems:'center',justifyContent:'center'},navIconActive:{backgroundColor:C.blueBg},navLabel:{fontSize:9,color:'#8491A3',fontWeight:'600'},navLabelActive:{color:C.blue,fontWeight:'900'},loading:{flex:1,alignItems:'center',justifyContent:'center'},loadingText:{fontSize:13,color:C.muted}
});