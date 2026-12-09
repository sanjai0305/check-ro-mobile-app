import React, { useEffect, useMemo, useState } from 'react';
import {
  Alert, KeyboardAvoidingView, Platform, SafeAreaView, ScrollView,
  StatusBar, StyleSheet, Text, TextInput, TouchableOpacity, View
} from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { Ionicons } from '@expo/vector-icons';

const STORAGE_KEY = 'check-ro-products-v2';
const C = {
  bg: '#F4F7FC', white: '#FFFFFF', blue: '#1769E8', ink: '#152238',
  muted: '#718096', border: '#E4EAF3', green: '#168346', greenBg: '#E7F7ED',
  amber: '#A96808', amberBg: '#FFF4DB', blueBg: '#EAF2FF', red: '#C04444'
};
const SWATCH = {
  black:'#20242B', white:'#FFFFFF', blue:'#2475E8', grey:'#AEB6C2',
  gray:'#AEB6C2', silver:'#C8CED7', red:'#DB4B4B', green:'#3D9B68',
  yellow:'#E7BD42', gold:'#CBA24B', purple:'#9270D8', pink:'#E58EAF',
  orange:'#E58A3A', brown:'#8D6749'
};
const makeId = () => String(Date.now()) + '-' + Math.random().toString(36).slice(2, 8);
const colorFor = name => SWATCH[String(name || '').trim().toLowerCase()] || '#D6DEEA';

function normalizeProduct(item, index) {
  const colors = Array.isArray(item.colors) ? item.colors.map((color, i) =>
    typeof color === 'string'
      ? { id: 'legacy-color-' + index + '-' + i, name: color, checked: !!item.checked }
      : { id: color.id || makeId(), name: color.name || '', checked: !!color.checked }
  ) : [];
  const checklist = Array.isArray(item.checklist) ? item.checklist.map(row => ({
    id: row.id || makeId(), label: row.label || '', checked: !!row.checked
  })) : [];
  const extras = Array.isArray(item.extras) ? item.extras.map(row => ({
    id: row.id || makeId(), label: row.label || '', value: row.value || ''
  })) : [];
  return {
    id: String(item.id || makeId()),
    name: item.name || '',
    description: item.description || '',
    colors,
    checklist,
    extras,
    updatedAt: item.updatedAt || Date.now()
  };
}

function Header({ title, subtitle, back, onBack }) {
  return <View style={s.header}>
    {back ? <TouchableOpacity onPress={onBack} style={s.back}><Ionicons name="arrow-back" size={22} color={C.ink}/></TouchableOpacity> : null}
    <View style={s.brandIcon}><Ionicons name="water" size={22} color="#fff"/></View>
    <View style={{flex:1}}><Text style={s.brandTitle}>{title}</Text><Text style={s.brandSub}>{subtitle}</Text></View>
    <View style={s.online}><View style={s.dot}/><Text style={s.onlineText}>Offline</Text></View>
  </View>;
}

function Stat({ label, value, tone, icon }) {
  const bg = tone === 'green' ? C.greenBg : tone === 'amber' ? C.amberBg : C.blueBg;
  const color = tone === 'green' ? C.green : tone === 'amber' ? C.amber : C.blue;
  return <View style={s.stat}>
    <View style={[s.statIcon,{backgroundColor:bg}]}><Ionicons name={icon} size={19} color={color}/></View>
    <Text style={s.statValue}>{value}</Text><Text style={s.statLabel}>{label}</Text>
  </View>;
}

function CheckBox({ checked, onPress, small=false }) {
  return <TouchableOpacity
    accessibilityRole="checkbox"
    accessibilityState={{ checked }}
    onPress={onPress}
    style={[s.checkbox, small && s.checkboxSmall, checked && s.checkedBox]}
  >
    {checked ? <Ionicons name="checkmark" size={small ? 14 : 18} color="#fff"/> : null}
  </TouchableOpacity>;
}

function Swatch({ name }) {
  return <View style={[s.swatch,{backgroundColor:colorFor(name),borderColor:String(name).toLowerCase()==='white'?'#C7D1DF':'#E4EAF3'}]}/>;
}

function Progress({ done, total }) {
  const percent = total ? Math.round(done / total * 100) : 0;
  return <View style={s.progressBlock}>
    <View style={s.progressTrack}><View style={[s.progressFill,{width:percent + '%'}]}/></View>
    <Text style={s.progressText}>{done}/{total} checked</Text>
  </View>;
}

function ProductCard({ item, onEdit, onDelete }) {
  const total = item.colors.length + item.checklist.length;
  const done = item.colors.filter(x=>x.checked).length + item.checklist.filter(x=>x.checked).length;
  const complete = total > 0 && done === total;
  return <View style={s.productCard}>
    <TouchableOpacity onPress={onEdit} activeOpacity={0.8} style={{flex:1}}>
      <View style={s.productTitleRow}>
        <Text style={s.productName}>{item.name}</Text>
        <View style={[s.pill,complete?s.pillGreen:s.pillAmber]}>
          <Text style={{fontSize:10,fontWeight:'800',color:complete?C.green:C.amber}}>{complete?'Completed':'In progress'}</Text>
        </View>
      </View>
      {item.description ? <Text numberOfLines={2} style={s.description}>{item.description}</Text> : null}
      <View style={s.summaryRows}>
        <View style={s.summaryLine}><Ionicons name="color-palette-outline" size={15} color={C.blue}/><Text style={s.summaryText}>Colours: {item.colors.filter(x=>x.checked).length}/{item.colors.length} checked</Text></View>
        <View style={s.summaryLine}><Ionicons name="checkbox-outline" size={15} color={C.blue}/><Text style={s.summaryText}>Checklist: {item.checklist.filter(x=>x.checked).length}/{item.checklist.length} checked</Text></View>
      </View>
      {item.colors.length > 0 ? <View style={s.cardSwatches}>{item.colors.slice(0,6).map(color=><View key={color.id} style={s.cardSwatchItem}><Swatch name={color.name}/><Text style={s.swatchText}>{color.name}</Text>{color.checked?<Ionicons name="checkmark-circle" size={13} color={C.green}/>:null}</View>)}</View> : null}
      <Progress done={done} total={total}/>
      <Text style={s.tapHint}>Tap to open and update details</Text>
    </TouchableOpacity>
    <TouchableOpacity onPress={onDelete} hitSlop={10} style={s.moreButton}><Ionicons name="ellipsis-vertical" size={19} color={C.muted}/></TouchableOpacity>
  </View>;
}

function AddButton({ label, onPress }) {
  return <TouchableOpacity onPress={onPress} style={s.addRowButton}>
    <Ionicons name="add-circle" size={19} color={C.blue}/>
    <Text style={s.addRowText}>{label}</Text>
  </TouchableOpacity>;
}

function FormSection({ title, subtitle, children }) {
  return <View style={s.formSection}>
    <Text style={s.sectionTitleSmall}>{title}</Text>
    {subtitle ? <Text style={s.sectionHint}>{subtitle}</Text> : null}
    {children}
  </View>;
}

function ProductForm({ initial, onSave, onCancel }) {
  const [name,setName] = useState(initial?.name || '');
  const [description,setDescription] = useState(initial?.description || '');
  const [colors,setColors] = useState(initial?.colors || []);
  const [checklist,setChecklist] = useState(initial?.checklist || []);
  const [extras,setExtras] = useState(initial?.extras || []);
  const [colorInput,setColorInput] = useState('');
  const [taskInput,setTaskInput] = useState('');
  const [extraLabel,setExtraLabel] = useState('');
  const [extraValue,setExtraValue] = useState('');
  const [error,setError] = useState('');

  const addColor = () => {
    const value = colorInput.trim();
    if (!value) return;
    if (colors.some(x=>x.name.toLowerCase()===value.toLowerCase())) {
      setError('This colour is already added.');
      return;
    }
    setColors(current=>[...current,{id:makeId(),name:value,checked:false}]);
    setColorInput('');
    setError('');
  };
  const toggleColor = id => setColors(current=>current.map(x=>x.id===id?{...x,checked:!x.checked}:x));
  const removeColor = id => setColors(current=>current.filter(x=>x.id!==id));

  const addTask = () => {
    const value = taskInput.trim();
    if (!value) return;
    setChecklist(current=>[...current,{id:makeId(),label:value,checked:false}]);
    setTaskInput('');
  };
  const toggleTask = id => setChecklist(current=>current.map(x=>x.id===id?{...x,checked:!x.checked}:x));
  const removeTask = id => setChecklist(current=>current.filter(x=>x.id!==id));

  const addExtra = () => {
    const label = extraLabel.trim();
    const value = extraValue.trim();
    if (!label || !value) {
      setError('Enter both extra field name and value.');
      return;
    }
    setExtras(current=>[...current,{id:makeId(),label,value}]);
    setExtraLabel('');
    setExtraValue('');
    setError('');
  };
  const removeExtra = id => setExtras(current=>current.filter(x=>x.id!==id));

  const submit = () => {
    if (!name.trim()) { setError('Please enter a product name.'); return; }
    if (!colors.length) { setError('Add at least one colour before saving.'); return; }
    onSave({
      id: initial?.id || makeId(),
      name: name.trim(),
      description: description.trim(),
      colors,
      checklist,
      extras,
      updatedAt: Date.now()
    });
  };

  return <KeyboardAvoidingView style={{flex:1}} behavior={Platform.OS==='ios'?'padding':undefined}>
    <ScrollView contentContainerStyle={s.formWrap} keyboardShouldPersistTaps="handled">
      <TouchableOpacity onPress={onCancel} style={s.backLink}><Ionicons name="arrow-back" size={19} color={C.ink}/><Text style={s.backText}>Back to products</Text></TouchableOpacity>
      <View style={s.formIcon}><Ionicons name={initial?'create-outline':'add-circle-outline'} size={28} color={C.blue}/></View>
      <Text style={s.formTitle}>{initial?'Update product':'Create product'}</Text>
      <Text style={s.formSub}>Add colours, check each one, and create your own checklist.</Text>

      <View style={s.formCard}>
        <FormSection title="1. Product details">
          <Text style={s.label}>Product name <Text style={{color:C.red}}>*</Text></Text>
          <TextInput value={name} onChangeText={v=>{setName(v);setError('');}} placeholder="e.g. RO-Plus 10L" placeholderTextColor="#9AA6B7" style={s.input} maxLength={100}/>
          <Text style={[s.label,{marginTop:15}]}>Description <Text style={s.optionalInline}>(Optional)</Text></Text>
          <TextInput value={description} onChangeText={setDescription} placeholder="Add product description..." placeholderTextColor="#9AA6B7" style={[s.input,s.textArea]} multiline textAlignVertical="top" maxLength={300}/>
        </FormSection>

        <FormSection title="2. Product colours" subtitle="Add each colour separately, then tick it when checked.">
          <View style={s.inputActionRow}>
            <TextInput value={colorInput} onChangeText={setColorInput} onSubmitEditing={addColor} returnKeyType="done" placeholder="Enter a colour (e.g. White)" placeholderTextColor="#9AA6B7" style={[s.input,{flex:1}]}/>
            <TouchableOpacity onPress={addColor} style={s.inlineAdd}><Ionicons name="add" size={19} color="#fff"/><Text style={s.inlineAddText}>Add colour</Text></TouchableOpacity>
          </View>
          {colors.length===0 ? <Text style={s.emptyHint}>No colours added yet.</Text> : colors.map(color=><View key={color.id} style={s.checkRow}>
            <CheckBox checked={color.checked} onPress={()=>toggleColor(color.id)} small/>
            <Swatch name={color.name}/>
            <Text style={[s.checkRowText,color.checked&&s.checkedText]}>{color.name}</Text>
            <Text style={s.rowState}>{color.checked?'Checked':'Pending'}</Text>
            <TouchableOpacity onPress={()=>removeColor(color.id)} hitSlop={8}><Ionicons name="close-circle-outline" size={19} color="#9AA6B7"/></TouchableOpacity>
          </View>)}
          {colors.length>0 ? <Text style={s.countHint}>{colors.filter(x=>x.checked).length} of {colors.length} colours checked</Text> : null}
        </FormSection>

        <FormSection title="3. Product checklist" subtitle="Add inspection steps or components and tick each completed item.">
          <View style={s.inputActionRow}>
            <TextInput value={taskInput} onChangeText={setTaskInput} onSubmitEditing={addTask} returnKeyType="done" placeholder="e.g. Body, Pipe, Adapter" placeholderTextColor="#9AA6B7" style={[s.input,{flex:1}]}/>
            <TouchableOpacity onPress={addTask} style={s.inlineAdd}><Ionicons name="add" size={19} color="#fff"/><Text style={s.inlineAddText}>Add item</Text></TouchableOpacity>
          </View>
          {checklist.length===0 ? <Text style={s.emptyHint}>No checklist items yet. Add only the checks you need.</Text> : checklist.map(item=><View key={item.id} style={s.checkRow}>
            <CheckBox checked={item.checked} onPress={()=>toggleTask(item.id)} small/>
            <Text style={[s.checkRowText,{flex:1},item.checked&&s.checkedText]}>{item.label}</Text>
            <Text style={s.rowState}>{item.checked?'Done':'Pending'}</Text>
            <TouchableOpacity onPress={()=>removeTask(item.id)} hitSlop={8}><Ionicons name="close-circle-outline" size={19} color="#9AA6B7"/></TouchableOpacity>
          </View>)}
          {checklist.length>0 ? <Text style={s.countHint}>{checklist.filter(x=>x.checked).length} of {checklist.length} checklist items done</Text> : null}
        </FormSection>

        <FormSection title="4. Extra details" subtitle="Add any additional information as name and value pairs.">
          {extras.map(item=><View key={item.id} style={s.extraSavedRow}>
            <View style={{flex:1}}><Text style={s.extraSavedLabel}>{item.label}</Text><Text style={s.extraSavedValue}>{item.value}</Text></View>
            <TouchableOpacity onPress={()=>removeExtra(item.id)} hitSlop={8}><Ionicons name="trash-outline" size={18} color={C.red}/></TouchableOpacity>
          </View>)}
          <TextInput value={extraLabel} onChangeText={setExtraLabel} placeholder="Field name (e.g. Model number)" placeholderTextColor="#9AA6B7" style={s.input}/>
          <TextInput value={extraValue} onChangeText={setExtraValue} placeholder="Value (e.g. RO-2026)" placeholderTextColor="#9AA6B7" style={[s.input,{marginTop:8}]}/>
          <AddButton label="Add extra detail" onPress={addExtra}/>
        </FormSection>

        {error ? <Text style={s.error}>{error}</Text> : null}
        <TouchableOpacity style={s.primary} onPress={submit}><Ionicons name="save-outline" size={20} color="#fff"/><Text style={s.primaryText}>{initial?'Save changes':'Create product'}</Text></TouchableOpacity>
        <Text style={s.localNote}><Ionicons name="phone-portrait-outline" size={12} color={C.green}/> Saved only on this phone</Text>
      </View>
    </ScrollView>
  </KeyboardAvoidingView>;
}

function Home({ products, onAdd, onEdit, onDelete }) {
  const [search,setSearch] = useState('');
  const [filter,setFilter] = useState('All');
  const complete = products.filter(p=>{
    const total=p.colors.length+p.checklist.length;
    const done=p.colors.filter(x=>x.checked).length+p.checklist.filter(x=>x.checked).length;
    return total>0 && done===total;
  }).length;
  const shown = useMemo(()=>products.filter(p=>{
    const q=search.trim().toLowerCase();
    const match=!q || p.name.toLowerCase().includes(q) || p.description.toLowerCase().includes(q) ||
      p.colors.some(x=>x.name.toLowerCase().includes(q)) || p.checklist.some(x=>x.label.toLowerCase().includes(q));
    const total=p.colors.length+p.checklist.length;
    const done=p.colors.filter(x=>x.checked).length+p.checklist.filter(x=>x.checked).length;
    const isComplete=total>0 && done===total;
    const status=filter==='All' || (filter==='Completed'?isComplete:!isComplete);
    return match && status;
  }),[products,search,filter]);
  return <ScrollView contentContainerStyle={s.content} keyboardShouldPersistTaps="handled">
    <View style={s.hero}><View style={s.heroIcon}><Ionicons name="scan-outline" size={25} color="#fff"/></View><View style={{flex:1}}><Text style={s.heroTitle}>Check RO</Text><Text style={s.heroSub}>Offline product inspection</Text></View><Ionicons name="shield-checkmark-outline" size={23} color="#fff"/></View>
    <View style={s.statsRow}>
      <Stat label="Products" value={products.length} tone="blue" icon="cube-outline"/>
      <Stat label="Completed" value={complete} tone="green" icon="checkmark-circle"/>
      <Stat label="Pending" value={products.length-complete} tone="amber" icon="time-outline"/>
    </View>
    <TouchableOpacity style={s.addBanner} onPress={onAdd}>
      <View style={s.addCircle}><Ionicons name="add" size={25} color="#fff"/></View>
      <View style={{flex:1}}><Text style={s.addTitle}>Create New Product</Text><Text style={s.addSub}>Add colours and your own checklist</Text></View>
      <Ionicons name="chevron-forward" size={21} color={C.blue}/>
    </TouchableOpacity>
    <View style={s.sectionHeading}><Text style={s.sectionTitle}>Product list</Text><Text style={s.sectionSub}>{products.length} product{products.length===1?'':'s'} saved on this phone</Text></View>
    <View style={s.search}><Ionicons name="search-outline" size={19} color={C.muted}/><TextInput value={search} onChangeText={setSearch} placeholder="Search product, colour or item..." placeholderTextColor="#9AA6B7" style={s.searchInput}/>{search?<TouchableOpacity onPress={()=>setSearch('')}><Ionicons name="close-circle" size={18} color={C.muted}/></TouchableOpacity>:null}</View>
    <View style={s.filters}>{['All','Pending','Completed'].map(x=><TouchableOpacity key={x} onPress={()=>setFilter(x)} style={[s.filter,filter===x&&s.filterActive]}><Text style={[s.filterText,filter===x&&s.filterTextActive]}>{x}</Text></TouchableOpacity>)}</View>
    {shown.length ? shown.map(item=><ProductCard key={item.id} item={item} onEdit={()=>onEdit(item)} onDelete={()=>onDelete(item)}/>) :
      <View style={s.empty}><View style={s.emptyIcon}><Ionicons name="clipboard-outline" size={34} color={C.blue}/></View><Text style={s.emptyTitle}>{products.length?'No matching products':'No products yet'}</Text><Text style={s.emptySub}>{products.length?'Try another search or filter.':'Create your first product, add its colours, and make a checklist for inspection.'}</Text>{!products.length?<TouchableOpacity style={s.primarySmall} onPress={onAdd}><Ionicons name="add" size={19} color="#fff"/><Text style={s.primaryText}>Create first product</Text></TouchableOpacity>:null}</View>}
  </ScrollView>;
}

function Reports({ products }) {
  const complete=products.filter(p=>{
    const total=p.colors.length+p.checklist.length;
    const done=p.colors.filter(x=>x.checked).length+p.checklist.filter(x=>x.checked).length;
    return total>0 && done===total;
  }).length;
  const totalChecks=products.reduce((n,p)=>n+p.colors.length+p.checklist.length,0);
  const doneChecks=products.reduce((n,p)=>n+p.colors.filter(x=>x.checked).length+p.checklist.filter(x=>x.checked).length,0);
  const percent=totalChecks?Math.round(doneChecks/totalChecks*100):0;
  return <ScrollView contentContainerStyle={s.content}>
    <Text style={s.sectionTitle}>Inspection report</Text><Text style={s.sectionSub}>Progress across your saved products</Text>
    <View style={s.reportCard}><Text style={s.reportEyebrow}>CHECKLIST COMPLETION</Text><Text style={s.reportPercent}>{percent}%</Text><View style={s.track}><View style={[s.fill,{width:percent+'%'}]}/></View><Text style={s.reportCaption}>{doneChecks} of {totalChecks} colours and checklist items checked</Text></View>
    <View style={s.reportStats}><Stat label="Products" value={products.length} tone="blue" icon="cube-outline"/><Stat label="Completed" value={complete} tone="green" icon="checkmark-circle"/><Stat label="Pending" value={products.length-complete} tone="amber" icon="time-outline"/></View>
  </ScrollView>;
}

function Settings({ onClear }) {
  return <ScrollView contentContainerStyle={s.content}><Text style={s.sectionTitle}>Settings</Text><Text style={s.sectionSub}>App and data preferences</Text>
    <View style={s.settingCard}><View style={s.settingIcon}><Ionicons name="phone-portrait-outline" size={21} color={C.blue}/></View><View style={{flex:1}}><Text style={s.addTitle}>Offline local storage</Text><Text style={s.settingDesc}>Products stay on this phone. No account or internet required.</Text></View><Ionicons name="checkmark-circle" size={21} color={C.green}/></View>
    <TouchableOpacity style={s.clearCard} onPress={onClear}><Ionicons name="trash-outline" size={22} color={C.red}/><View style={{flex:1}}><Text style={{fontWeight:'800',color:C.red}}>Clear all products</Text><Text style={s.settingDesc}>Permanently remove all saved entries.</Text></View><Ionicons name="chevron-forward" size={19} color={C.red}/></TouchableOpacity>
    <Text style={s.version}>Check RO · Offline · Version 1.1.0</Text>
  </ScrollView>;
}

export default function App() {
  const [products,setProducts] = useState([]);
  const [tab,setTab] = useState('home');
  const [editing,setEditing] = useState(null);
  const [ready,setReady] = useState(false);

  useEffect(()=>{
    let alive=true;
    (async()=>{
      try {
        const raw=await AsyncStorage.getItem(STORAGE_KEY);
        if(raw && alive) {
          const parsed=JSON.parse(raw);
          if(Array.isArray(parsed)) setProducts(parsed.map(normalizeProduct));
        } else {
          const oldRaw=await AsyncStorage.getItem('check-ro-products-v1');
          if(oldRaw && alive) {
            const old=JSON.parse(oldRaw);
            if(Array.isArray(old)) setProducts(old.map(normalizeProduct));
          }
        }
      } catch(e) {
        Alert.alert('Storage issue','Could not load saved products from this phone.');
      } finally {
        if(alive) setReady(true);
      }
    })();
    return ()=>{alive=false;};
  },[]);

  useEffect(()=>{
    if(ready) AsyncStorage.setItem(STORAGE_KEY,JSON.stringify(products))
      .catch(()=>Alert.alert('Save issue','Could not save the latest changes on this phone.'));
  },[products,ready]);

  const openNew=()=>{setEditing(null);setTab('form');};
  const openEdit=item=>{setEditing(item);setTab('form');};
  const saveProduct=data=>{
    setProducts(current=>{
      const exists=current.some(p=>p.id===data.id);
      return exists ? current.map(p=>p.id===data.id?data:p) : [data,...current];
    });
    setEditing(null);
    setTab('home');
  };
  const remove=item=>Alert.alert('Delete product?','Remove '+item.name+' and its colour/checklist details?',[
    {text:'Cancel',style:'cancel'},
    {text:'Delete',style:'destructive',onPress:()=>setProducts(current=>current.filter(p=>p.id!==item.id))}
  ]);
  const clear=()=>products.length?Alert.alert('Clear all products?','This permanently removes every product saved on this phone.',[
    {text:'Cancel',style:'cancel'},
    {text:'Clear all',style:'destructive',onPress:()=>setProducts([])}
  ]):Alert.alert('No products','Your product list is already empty.');

  const tabs=[
    {key:'home',label:'Home',icon:'home-outline',active:'home'},
    {key:'add',label:'Add product',icon:'add-circle-outline',active:'add-circle'},
    {key:'reports',label:'Reports',icon:'bar-chart-outline',active:'bar-chart'},
    {key:'settings',label:'Settings',icon:'settings-outline',active:'settings'}
  ];

  return <SafeAreaView style={s.safe}>
    <StatusBar barStyle="dark-content" backgroundColor={C.bg}/>
    <Header title="CHECK RO" subtitle="Product inspection" back={tab==='form'} onBack={()=>{setEditing(null);setTab('home');}}/>
    <View style={{flex:1}}>
      {!ready ? <View style={s.loading}><Text style={s.loadingText}>Loading saved products...</Text></View>
      : tab==='home' ? <Home products={products} onAdd={openNew} onEdit={openEdit} onDelete={remove}/>
      : tab==='form' ? <ProductForm key={editing?.id || 'new-product'} initial={editing} onSave={saveProduct} onCancel={()=>{setEditing(null);setTab('home');}}/>
      : tab==='reports' ? <Reports products={products}/>
      : <Settings onClear={clear}/>}
    </View>
    {tab!=='form' ? <View style={s.bottom}>{tabs.map(t=>{
      const active=tab===t.key || (t.key==='add' && tab==='form');
      return <TouchableOpacity key={t.key} onPress={()=>t.key==='add'?openNew():setTab(t.key)} style={s.nav}>
        <View style={[s.navIcon,active&&s.navIconActive]}><Ionicons name={active?t.active:t.icon} size={21} color={active?C.blue:'#7B8798'}/></View>
        <Text style={[s.navLabel,active&&s.navLabelActive]}>{t.label}</Text>
      </TouchableOpacity>;
    })}</View> : null}
  </SafeAreaView>;
}

const s=StyleSheet.create({
  safe:{flex:1,backgroundColor:C.bg},
  header:{height:62,paddingHorizontal:18,flexDirection:'row',alignItems:'center',gap:10},
  back:{paddingRight:1},
  brandIcon:{width:36,height:36,borderRadius:12,backgroundColor:C.blue,alignItems:'center',justifyContent:'center'},
  brandTitle:{fontSize:14,fontWeight:'900',letterSpacing:1,color:C.ink},
  brandSub:{fontSize:10,color:C.muted,marginTop:2},
  online:{flexDirection:'row',alignItems:'center',gap:5,backgroundColor:'#EAF7EF',borderRadius:20,paddingHorizontal:9,paddingVertical:6},
  dot:{width:6,height:6,borderRadius:3,backgroundColor:'#239B5C'},
  onlineText:{fontSize:10,fontWeight:'700',color:'#26764C'},
  content:{paddingHorizontal:16,paddingTop:7,paddingBottom:24},
  hero:{backgroundColor:C.blue,borderRadius:20,padding:17,flexDirection:'row',alignItems:'center',gap:12,marginBottom:14},
  heroIcon:{width:46,height:46,borderRadius:15,backgroundColor:'rgba(255,255,255,0.18)',alignItems:'center',justifyContent:'center'},
  heroTitle:{fontSize:22,fontWeight:'900',color:'#fff'},
  heroSub:{fontSize:11,color:'#DCEAFF',marginTop:3},
  statsRow:{flexDirection:'row',gap:8,marginBottom:13},
  stat:{flex:1,backgroundColor:'#fff',borderWidth:1,borderColor:C.border,borderRadius:16,padding:11,minHeight:103},
  statIcon:{width:31,height:31,borderRadius:11,alignItems:'center',justifyContent:'center',marginBottom:6},
  statValue:{fontSize:21,fontWeight:'900',color:C.ink},
  statLabel:{fontSize:10,fontWeight:'700',color:C.muted,marginTop:1},
  addBanner:{flexDirection:'row',alignItems:'center',gap:11,padding:13,backgroundColor:'#fff',borderRadius:17,borderWidth:1,borderColor:'#DCE8FA',marginBottom:20},
  addCircle:{width:42,height:42,borderRadius:14,backgroundColor:C.blue,alignItems:'center',justifyContent:'center'},
  addTitle:{fontSize:14,fontWeight:'800',color:C.ink},
  addSub:{fontSize:10,color:C.muted,marginTop:3},
  sectionHeading:{marginBottom:11},
  sectionTitle:{fontSize:19,fontWeight:'900',color:C.ink},
  sectionSub:{fontSize:11,color:C.muted,marginTop:3,marginBottom:12},
  search:{height:46,backgroundColor:'#fff',borderColor:C.border,borderWidth:1,borderRadius:13,paddingHorizontal:12,flexDirection:'row',alignItems:'center',gap:8,marginBottom:10},
  searchInput:{flex:1,fontSize:12,color:C.ink,paddingVertical:0},
  filters:{flexDirection:'row',gap:8,marginBottom:12},
  filter:{backgroundColor:'#E9EEF6',paddingVertical:8,paddingHorizontal:14,borderRadius:20},
  filterActive:{backgroundColor:C.blue},
  filterText:{fontSize:11,fontWeight:'700',color:'#66758A'},
  filterTextActive:{color:'#fff'},
  productCard:{flexDirection:'row',gap:6,padding:14,backgroundColor:'#fff',borderRadius:17,borderWidth:1,borderColor:C.border,marginBottom:10},
  productTitleRow:{flexDirection:'row',alignItems:'center',gap:7},
  productName:{flex:1,fontSize:15,fontWeight:'900',color:C.ink},
  pill:{paddingVertical:5,paddingHorizontal:8,borderRadius:20},
  pillGreen:{backgroundColor:C.greenBg},
  pillAmber:{backgroundColor:C.amberBg},
  description:{fontSize:11,color:'#66758A',lineHeight:16,marginTop:5},
  summaryRows:{gap:5,marginTop:10},
  summaryLine:{flexDirection:'row',alignItems:'center',gap:6},
  summaryText:{fontSize:11,color:'#536176',fontWeight:'600'},
  cardSwatches:{flexDirection:'row',flexWrap:'wrap',gap:10,marginTop:10},
  cardSwatchItem:{flexDirection:'row',alignItems:'center',gap:4},
  swatch:{width:14,height:14,borderRadius:7,borderWidth:1},
  swatchText:{fontSize:10,color:'#536176'},
  progressBlock:{marginTop:12,flexDirection:'row',alignItems:'center',gap:8},
  progressTrack:{height:6,flex:1,backgroundColor:'#EAF0F7',borderRadius:5,overflow:'hidden'},
  progressFill:{height:6,backgroundColor:C.green,borderRadius:5},
  progressText:{fontSize:9,color:C.muted,fontWeight:'700'},
  tapHint:{fontSize:9,color:'#9AA6B7',marginTop:7},
  moreButton:{paddingHorizontal:3,paddingTop:2},
  empty:{alignItems:'center',backgroundColor:'#fff',borderWidth:1,borderColor:C.border,borderRadius:19,padding:25},
  emptyIcon:{width:65,height:65,borderRadius:21,backgroundColor:C.blueBg,alignItems:'center',justifyContent:'center',marginBottom:12},
  emptyTitle:{fontSize:16,fontWeight:'900',color:C.ink},
  emptySub:{fontSize:11,color:C.muted,textAlign:'center',lineHeight:17,marginTop:6,marginBottom:15},
  primarySmall:{flexDirection:'row',alignItems:'center',gap:7,backgroundColor:C.blue,paddingHorizontal:15,paddingVertical:10,borderRadius:12},
  formWrap:{padding:16,paddingBottom:30},
  backLink:{flexDirection:'row',alignItems:'center',gap:7,marginBottom:16},
  backText:{fontSize:12,fontWeight:'700',color:C.ink},
  formIcon:{width:50,height:50,borderRadius:16,backgroundColor:C.blueBg,alignItems:'center',justifyContent:'center',marginBottom:11},
  formTitle:{fontSize:24,fontWeight:'900',color:C.ink},
  formSub:{fontSize:11,color:C.muted,marginTop:4,marginBottom:15},
  formCard:{backgroundColor:'#fff',borderRadius:19,borderWidth:1,borderColor:C.border,padding:15},
  formSection:{marginBottom:20},
  sectionTitleSmall:{fontSize:14,fontWeight:'900',color:C.ink},
  sectionHint:{fontSize:10,color:C.muted,marginTop:3,marginBottom:10,lineHeight:15},
  label:{fontSize:12,fontWeight:'800',color:C.ink,marginBottom:8},
  optionalInline:{fontSize:10,fontWeight:'500',color:C.muted},
  input:{minHeight:46,borderRadius:11,borderWidth:1,borderColor:'#DCE4EF',paddingHorizontal:11,color:C.ink,fontSize:12,backgroundColor:'#FCFDFF'},
  textArea:{height:78,paddingTop:10},
  inputActionRow:{flexDirection:'row',alignItems:'center',gap:7},
  inlineAdd:{height:46,paddingHorizontal:10,backgroundColor:C.blue,borderRadius:11,flexDirection:'row',alignItems:'center',justifyContent:'center',gap:3},
  inlineAddText:{fontSize:10,fontWeight:'900',color:'#fff'},
  emptyHint:{fontSize:10,color:'#98A4B4',paddingVertical:10},
  checkRow:{minHeight:43,flexDirection:'row',alignItems:'center',gap:9,paddingVertical:6,borderBottomWidth:1,borderBottomColor:'#EEF2F7'},
  checkbox:{width:25,height:25,borderRadius:8,borderWidth:1.7,borderColor:'#A6B2C2',alignItems:'center',justifyContent:'center'},
  checkboxSmall:{width:22,height:22,borderRadius:7},
  checkedBox:{backgroundColor:C.green,borderColor:C.green},
  checkRowText:{fontSize:12,fontWeight:'700',color:C.ink},
  checkedText:{color:C.muted,textDecorationLine:'line-through'},
  rowState:{fontSize:9,color:C.muted,marginRight:1},
  countHint:{fontSize:10,color:C.green,fontWeight:'800',marginTop:8},
  addRowButton:{flexDirection:'row',alignItems:'center',gap:7,paddingVertical:10},
  addRowText:{fontSize:11,fontWeight:'800',color:C.blue},
  extraSavedRow:{flexDirection:'row',alignItems:'center',backgroundColor:'#F7F9FC',borderRadius:10,padding:10,marginBottom:7},
  extraSavedLabel:{fontSize:10,fontWeight:'800',color:C.muted},
  extraSavedValue:{fontSize:12,fontWeight:'700',color:C.ink,marginTop:2},
  error:{fontSize:11,color:C.red,marginTop:2,fontWeight:'700'},
  primary:{height:49,backgroundColor:C.blue,borderRadius:12,marginTop:12,flexDirection:'row',alignItems:'center',justifyContent:'center',gap:8},
  primaryText:{fontSize:13,fontWeight:'900',color:'#fff'},
  localNote:{fontSize:10,color:C.green,textAlign:'center',marginTop:10},
  reportCard:{backgroundColor:C.blue,borderRadius:19,padding:20,marginTop:5},
  reportEyebrow:{fontSize:10,fontWeight:'900',letterSpacing:1,color:'#DCEAFF'},
  reportPercent:{fontSize:42,fontWeight:'900',color:'#fff',marginTop:7},
  track:{height:9,backgroundColor:'rgba(255,255,255,0.23)',borderRadius:9,overflow:'hidden',marginTop:10},
  fill:{height:9,backgroundColor:'#fff',borderRadius:9},
  reportCaption:{fontSize:11,color:'#E3EEFF',marginTop:10},
  reportStats:{flexDirection:'row',gap:8,marginTop:14},
  settingCard:{flexDirection:'row',alignItems:'center',gap:11,backgroundColor:'#fff',padding:14,borderRadius:16,borderWidth:1,borderColor:C.border,marginTop:12},
  settingIcon:{width:40,height:40,borderRadius:12,backgroundColor:C.blueBg,alignItems:'center',justifyContent:'center'},
  settingDesc:{fontSize:10,color:C.muted,marginTop:3,lineHeight:15},
  clearCard:{flexDirection:'row',alignItems:'center',gap:11,backgroundColor:'#fff',padding:14,borderRadius:16,borderWidth:1,borderColor:'#F1DCDC',marginTop:10},
  version:{fontSize:10,color:'#9AA6B7',textAlign:'center',marginTop:28},
  bottom:{minHeight:64,paddingBottom:Platform.OS==='android'?5:0,backgroundColor:'#fff',borderTopWidth:1,borderTopColor:C.border,flexDirection:'row',alignItems:'center',justifyContent:'space-around'},
  nav:{flex:1,alignItems:'center',justifyContent:'center',paddingTop:5,gap:2},
  navIcon:{width:36,height:29,borderRadius:10,alignItems:'center',justifyContent:'center'},
  navIconActive:{backgroundColor:C.blueBg},
  navLabel:{fontSize:9,color:'#8491A3',fontWeight:'600'},
  navLabelActive:{color:C.blue,fontWeight:'900'},
  loading:{flex:1,alignItems:'center',justifyContent:'center'},
  loadingText:{fontSize:13,color:C.muted}
});
