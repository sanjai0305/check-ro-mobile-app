import React, { useEffect, useMemo, useState } from 'react';
import {
  Alert, KeyboardAvoidingView, Platform, SafeAreaView, ScrollView,
  StatusBar, StyleSheet, Text, TextInput, TouchableOpacity, View
} from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { Ionicons } from '@expo/vector-icons';

const STORAGE_KEY = 'check-ro-products-v3';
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
      ? { id: 'old-color-' + index + '-' + i, name: color, checked: !!item.checked }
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
    extras
  };
}

function Header({ back, onBack }) {
  return <View style={s.header}>
    {back ? <TouchableOpacity onPress={onBack} style={s.back}><Ionicons name="arrow-back" size={22} color={C.ink}/></TouchableOpacity> : null}
    <View style={s.brandIcon}><Ionicons name="water" size={22} color="#fff"/></View>
    <View style={{flex:1}}>
      <Text style={s.brandTitle}>CHECK RO</Text>
      <Text style={s.brandSub}>Product inspection checklist</Text>
    </View>
    <View style={s.offlineBadge}><View style={s.dot}/><Text style={s.offlineText}>Offline</Text></View>
  </View>;
}

function Stat({ label, value, tone, icon }) {
  const bg = tone === 'green' ? C.greenBg : tone === 'amber' ? C.amberBg : C.blueBg;
  const color = tone === 'green' ? C.green : tone === 'amber' ? C.amber : C.blue;
  return <View style={s.stat}>
    <View style={[s.statIcon,{backgroundColor:bg}]}><Ionicons name={icon} size={19} color={color}/></View>
    <Text style={s.statValue}>{value}</Text>
    <Text style={s.statLabel}>{label}</Text>
  </View>;
}

function CheckBox({ checked, onPress }) {
  return <TouchableOpacity
    accessibilityRole="checkbox"
    accessibilityState={{checked}}
    onPress={onPress}
    style={[s.checkbox, checked && s.checkboxOn]}
  >
    {checked ? <Ionicons name="checkmark" size={17} color="#fff"/> : null}
  </TouchableOpacity>;
}

function Swatch({ name }) {
  const isWhite = String(name).trim().toLowerCase() === 'white';
  return <View style={[s.swatch,{backgroundColor:colorFor(name),borderColor:isWhite?'#BFCADA':'#E4EAF3'}]}/>;
}

function ProgressBar({ done, total }) {
  const pct = total ? Math.round(done / total * 100) : 0;
  return <View style={s.progressWrap}>
    <View style={s.progressTrack}><View style={[s.progressFill,{width:pct+'%'}]}/></View>
    <Text style={s.progressLabel}>{done}/{total} checked</Text>
  </View>;
}

function ProductCard({ product, onPress, onDelete }) {
  const colorDone = product.colors.filter(x=>x.checked).length;
  const taskDone = product.checklist.filter(x=>x.checked).length;
  const total = product.colors.length + product.checklist.length;
  const done = colorDone + taskDone;
  const complete = total > 0 && done === total;
  return <View style={s.productCard}>
    <TouchableOpacity style={{flex:1}} onPress={onPress} activeOpacity={0.8}>
      <View style={s.productTopLine}>
        <Text style={s.productName}>{product.name}</Text>
        <View style={[s.statusPill,complete?s.statusDone:s.statusPending]}>
          <Text style={[s.statusText,{color:complete?C.green:C.amber}]}>{complete?'Completed':'Pending'}</Text>
        </View>
      </View>
      {product.description ? <Text numberOfLines={2} style={s.productDescription}>{product.description}</Text> : null}
      <View style={s.summaryLine}>
        <Ionicons name="color-palette-outline" size={15} color={C.blue}/>
        <Text style={s.summaryText}>Colours: {colorDone}/{product.colors.length} checked</Text>
        <View style={s.summaryDivider}/>
        <Ionicons name="checkbox-outline" size={15} color={C.blue}/>
        <Text style={s.summaryText}>Checklist: {taskDone}/{product.checklist.length}</Text>
      </View>
      {product.colors.length > 0 ? <View style={s.miniColors}>
        {product.colors.slice(0,7).map(item=><View key={item.id} style={s.miniColor}>
          <Swatch name={item.name}/>
          <Text style={s.miniColorText}>{item.name}</Text>
          {item.checked?<Ionicons name="checkmark-circle" size={12} color={C.green}/>:null}
        </View>)}
        {product.colors.length>7?<Text style={s.moreColors}>+{product.colors.length-7}</Text>:null}
      </View> : null}
      <ProgressBar done={done} total={total}/>
      <Text style={s.openHint}>Tap to open product and update checks</Text>
    </TouchableOpacity>
    <TouchableOpacity onPress={onDelete} hitSlop={10} style={s.deleteIcon}>
      <Ionicons name="trash-outline" size={18} color={C.red}/>
    </TouchableOpacity>
  </View>;
}

function AddProductScreen({ onCreate, onCancel }) {
  const [name,setName] = useState('');
  const [description,setDescription] = useState('');
  const [error,setError] = useState('');
  const submit = () => {
    if (!name.trim()) {
      setError('Enter a product name first.');
      return;
    }
    onCreate({id:makeId(),name:name.trim(),description:description.trim(),colors:[],checklist:[],extras:[]});
  };
  return <KeyboardAvoidingView style={{flex:1}} behavior={Platform.OS==='ios'?'padding':undefined}>
    <ScrollView contentContainerStyle={s.formPage} keyboardShouldPersistTaps="handled">
      <TouchableOpacity onPress={onCancel} style={s.backLink}>
        <Ionicons name="arrow-back" size={19} color={C.ink}/>
        <Text style={s.backText}>Back to products</Text>
      </TouchableOpacity>
      <View style={s.formIcon}><Ionicons name="cube-outline" size={27} color={C.blue}/></View>
      <Text style={s.formTitle}>Create one product</Text>
      <Text style={s.formSubtitle}>First save the product name. Next, you can add as many colours and checklist items as you need.</Text>
      <View style={s.formCard}>
        <Text style={s.label}>Product name <Text style={{color:C.red}}>*</Text></Text>
        <TextInput
          value={name}
          onChangeText={v=>{setName(v);setError('');}}
          placeholder="Example: RO Machine Model A"
          placeholderTextColor="#9AA6B7"
          style={s.input}
          maxLength={100}
          returnKeyType="next"
        />
        <Text style={[s.label,{marginTop:18}]}>Description <Text style={s.optional}>(Optional)</Text></Text>
        <TextInput
          value={description}
          onChangeText={setDescription}
          placeholder="Add product description if needed..."
          placeholderTextColor="#9AA6B7"
          style={[s.input,s.textArea]}
          multiline
          textAlignVertical="top"
          maxLength={300}
        />
        {error?<Text style={s.error}>{error}</Text>:null}
        <TouchableOpacity style={s.primaryButton} onPress={submit}>
          <Ionicons name="add-circle-outline" size={20} color="#fff"/>
          <Text style={s.primaryButtonText}>Create product</Text>
        </TouchableOpacity>
      </View>
    </ScrollView>
  </KeyboardAvoidingView>;
}

function SectionTitle({ number, title, subtitle, count }) {
  return <View style={s.sectionHead}>
    <View style={s.sectionNumber}><Text style={s.sectionNumberText}>{number}</Text></View>
    <View style={{flex:1}}>
      <Text style={s.sectionTitle}>{title}</Text>
      {subtitle?<Text style={s.sectionSubtitle}>{subtitle}</Text>:null}
    </View>
    <Text style={s.sectionCount}>{count}</Text>
  </View>;
}

function AddRow({ placeholder, value, onChangeText, onAdd, buttonText }) {
  return <View style={s.addInputRow}>
    <TextInput
      value={value}
      onChangeText={onChangeText}
      onSubmitEditing={onAdd}
      returnKeyType="done"
      placeholder={placeholder}
      placeholderTextColor="#9AA6B7"
      style={[s.input,{flex:1}]}
    />
    <TouchableOpacity onPress={onAdd} style={s.addItemButton}>
      <Ionicons name="add" size={19} color="#fff"/>
      <Text style={s.addItemButtonText}>{buttonText}</Text>
    </TouchableOpacity>
  </View>;
}

function DetailRow({ label, checked, onToggle, onDelete, swatch }) {
  return <View style={s.detailRow}>
    <CheckBox checked={checked} onPress={onToggle}/>
    {swatch ? <Swatch name={label}/> : null}
    <Text style={[s.detailRowLabel,checked&&s.detailRowChecked]}>{label}</Text>
    <Text style={[s.rowStatus,checked&&s.rowStatusChecked]}>{checked?'Checked':'Pending'}</Text>
    <TouchableOpacity onPress={onDelete} hitSlop={8} style={s.rowDelete}>
      <Ionicons name="close-circle-outline" size={19} color="#9AA6B7"/>
    </TouchableOpacity>
  </View>;
}

function ProductDetailScreen({ product, onUpdate, onBack }) {
  const [colorInput,setColorInput] = useState('');
  const [taskInput,setTaskInput] = useState('');
  const [extraName,setExtraName] = useState('');
  const [extraValue,setExtraValue] = useState('');
  const [error,setError] = useState('');

  const addColor = () => {
    const name = colorInput.trim();
    if (!name) return;
    if (product.colors.some(c=>c.name.toLowerCase()===name.toLowerCase())) {
      setError('This colour has already been added.');
      return;
    }
    onUpdate({...product,colors:[...product.colors,{id:makeId(),name,checked:false}]});
    setColorInput('');
    setError('');
  };
  const toggleColor = id => onUpdate({...product,colors:product.colors.map(c=>c.id===id?{...c,checked:!c.checked}:c)});
  const deleteColor = id => onUpdate({...product,colors:product.colors.filter(c=>c.id!==id)});

  const addTask = () => {
    const label = taskInput.trim();
    if (!label) return;
    onUpdate({...product,checklist:[...product.checklist,{id:makeId(),label,checked:false}]});
    setTaskInput('');
    setError('');
  };
  const toggleTask = id => onUpdate({...product,checklist:product.checklist.map(t=>t.id===id?{...t,checked:!t.checked}:t)});
  const deleteTask = id => onUpdate({...product,checklist:product.checklist.filter(t=>t.id!==id)});

  const addExtra = () => {
    if (!extraName.trim() || !extraValue.trim()) {
      setError('Enter both an extra field name and its value.');
      return;
    }
    onUpdate({...product,extras:[...product.extras,{id:makeId(),label:extraName.trim(),value:extraValue.trim()}]});
    setExtraName('');
    setExtraValue('');
    setError('');
  };
  const deleteExtra = id => onUpdate({...product,extras:product.extras.filter(x=>x.id!==id)});

  const colorDone=product.colors.filter(x=>x.checked).length;
  const taskDone=product.checklist.filter(x=>x.checked).length;
  const total=product.colors.length+product.checklist.length;
  const done=colorDone+taskDone;

  return <KeyboardAvoidingView style={{flex:1}} behavior={Platform.OS==='ios'?'padding':undefined}>
    <ScrollView contentContainerStyle={s.detailPage} keyboardShouldPersistTaps="handled">
      <TouchableOpacity onPress={onBack} style={s.backLink}>
        <Ionicons name="arrow-back" size={19} color={C.ink}/>
        <Text style={s.backText}>Back to products</Text>
      </TouchableOpacity>

      <View style={s.detailHero}>
        <View style={s.detailHeroIcon}><Ionicons name="cube" size={24} color="#fff"/></View>
        <View style={{flex:1}}>
          <Text style={s.detailProductName}>{product.name}</Text>
          <Text style={s.detailProductSub}>One product · Multiple colours · One checklist</Text>
        </View>
      </View>
      {product.description?<Text style={s.detailDescription}>{product.description}</Text>:null}
      <View style={s.overallProgress}>
        <View style={s.overallProgressTop}>
          <Text style={s.overallProgressTitle}>Product checking progress</Text>
          <Text style={s.overallProgressValue}>{total?Math.round(done/total*100):0}%</Text>
        </View>
        <ProgressBar done={done} total={total}/>
      </View>

      <View style={s.sectionCard}>
        <SectionTitle
          number="1"
          title="Product colours"
          subtitle="Add multiple colours. Tick each colour separately after checking it."
          count={product.colors.length+' colours'}
        />
        <AddRow
          value={colorInput}
          onChangeText={v=>{setColorInput(v);setError('');}}
          onAdd={addColor}
          placeholder="Type a colour (e.g. White)"
          buttonText="Add colour"
        />
        {product.colors.length===0
          ? <Text style={s.emptySectionText}>No colours added. Add the first colour above.</Text>
          : <View style={s.rowsList}>{product.colors.map(color=><DetailRow
              key={color.id}
              label={color.name}
              checked={color.checked}
              swatch
              onToggle={()=>toggleColor(color.id)}
              onDelete={()=>Alert.alert('Remove colour?', 'Remove '+color.name+' from this product?',[
                {text:'Cancel',style:'cancel'},
                {text:'Remove',style:'destructive',onPress:()=>deleteColor(color.id)}
              ])}
            />)}</View>
        }
        {product.colors.length>0?<Text style={s.sectionFooter}>{colorDone} of {product.colors.length} colours checked</Text>:null}
      </View>

      <View style={s.sectionCard}>
        <SectionTitle
          number="2"
          title="Product checklist"
          subtitle="Create multiple check items under this one product. Tick each item when done."
          count={product.checklist.length+' items'}
        />
        <AddRow
          value={taskInput}
          onChangeText={setTaskInput}
          onAdd={addTask}
          placeholder="Type a check item (e.g. Body condition)"
          buttonText="Add item"
        />
        {product.checklist.length===0
          ? <Text style={s.emptySectionText}>No checklist items. Add the checks you need above.</Text>
          : <View style={s.rowsList}>{product.checklist.map(item=><DetailRow
              key={item.id}
              label={item.label}
              checked={item.checked}
              onToggle={()=>toggleTask(item.id)}
              onDelete={()=>Alert.alert('Remove checklist item?', 'Remove "'+item.label+'"?',[
                {text:'Cancel',style:'cancel'},
                {text:'Remove',style:'destructive',onPress:()=>deleteTask(item.id)}
              ])}
            />)}</View>
        }
        {product.checklist.length>0?<Text style={s.sectionFooter}>{taskDone} of {product.checklist.length} checklist items checked</Text>:null}
      </View>

      <View style={s.sectionCard}>
        <SectionTitle
          number="3"
          title="Extra details"
          subtitle="Optional information such as model number, serial number or remarks."
          count={product.extras.length+' fields'}
        />
        {product.extras.map(item=><View key={item.id} style={s.extraRow}>
          <View style={{flex:1}}>
            <Text style={s.extraLabel}>{item.label}</Text>
            <Text style={s.extraValue}>{item.value}</Text>
          </View>
          <TouchableOpacity onPress={()=>deleteExtra(item.id)} hitSlop={8}>
            <Ionicons name="trash-outline" size={18} color={C.red}/>
          </TouchableOpacity>
        </View>)}
        <TextInput value={extraName} onChangeText={setExtraName} placeholder="Field name (e.g. Model number)" placeholderTextColor="#9AA6B7" style={s.input}/>
        <TextInput value={extraValue} onChangeText={setExtraValue} placeholder="Enter value" placeholderTextColor="#9AA6B7" style={[s.input,{marginTop:8}]}/>
        <TouchableOpacity style={s.extraAddButton} onPress={addExtra}>
          <Ionicons name="add-circle-outline" size={18} color={C.blue}/>
          <Text style={s.extraAddText}>Add extra detail</Text>
        </TouchableOpacity>
      </View>
      {error?<Text style={s.error}>{error}</Text>:null}
      <View style={s.savedNotice}><Ionicons name="checkmark-circle" size={16} color={C.green}/><Text style={s.savedNoticeText}>Every change is saved automatically on this phone.</Text></View>
    </ScrollView>
  </KeyboardAvoidingView>;
}

function Home({ products, onAdd, onOpen, onDelete }) {
  const [search,setSearch]=useState('');
  const [filter,setFilter]=useState('All');
  const completed=products.filter(p=>{
    const total=p.colors.length+p.checklist.length;
    return total>0 && p.colors.every(x=>x.checked) && p.checklist.every(x=>x.checked);
  }).length;
  const shown=useMemo(()=>products.filter(p=>{
    const q=search.trim().toLowerCase();
    const match=!q || p.name.toLowerCase().includes(q) || p.description.toLowerCase().includes(q) ||
      p.colors.some(x=>x.name.toLowerCase().includes(q)) || p.checklist.some(x=>x.label.toLowerCase().includes(q));
    const total=p.colors.length+p.checklist.length;
    const complete=total>0 && p.colors.every(x=>x.checked) && p.checklist.every(x=>x.checked);
    return match && (filter==='All' || (filter==='Completed'?complete:!complete));
  }),[products,search,filter]);

  return <ScrollView contentContainerStyle={s.content} keyboardShouldPersistTaps="handled">
    <View style={s.hero}>
      <View style={s.heroIcon}><Ionicons name="clipboard" size={24} color="#fff"/></View>
      <View style={{flex:1}}>
        <Text style={s.heroTitle}>Product inspection</Text>
        <Text style={s.heroSubtitle}>Create product → Add colours → Add checklist</Text>
      </View>
      <Ionicons name="shield-checkmark-outline" size={23} color="#fff"/>
    </View>
    <View style={s.statsRow}>
      <Stat label="Products" value={products.length} tone="blue" icon="cube-outline"/>
      <Stat label="Completed" value={completed} tone="green" icon="checkmark-circle"/>
      <Stat label="Pending" value={products.length-completed} tone="amber" icon="time-outline"/>
    </View>
    <TouchableOpacity style={s.addProductBanner} onPress={onAdd}>
      <View style={s.addProductIcon}><Ionicons name="add" size={25} color="#fff"/></View>
      <View style={{flex:1}}>
        <Text style={s.addProductTitle}>Create product</Text>
        <Text style={s.addProductSubtitle}>Start with one product name</Text>
      </View>
      <Ionicons name="chevron-forward" size={21} color={C.blue}/>
    </TouchableOpacity>
    <View style={s.listHeading}>
      <Text style={s.listTitle}>Your products</Text>
      <Text style={s.listSubtitle}>{products.length} saved on this phone</Text>
    </View>
    <View style={s.searchBox}>
      <Ionicons name="search-outline" size={19} color={C.muted}/>
      <TextInput value={search} onChangeText={setSearch} placeholder="Search product, colour or check item..." placeholderTextColor="#9AA6B7" style={s.searchInput}/>
      {search?<TouchableOpacity onPress={()=>setSearch('')}><Ionicons name="close-circle" size={18} color={C.muted}/></TouchableOpacity>:null}
    </View>
    <View style={s.filters}>{['All','Pending','Completed'].map(x=><TouchableOpacity key={x} onPress={()=>setFilter(x)} style={[s.filter,filter===x&&s.filterActive]}><Text style={[s.filterText,filter===x&&s.filterTextActive]}>{x}</Text></TouchableOpacity>)}</View>
    {shown.length ? shown.map(product=><ProductCard
      key={product.id}
      product={product}
      onPress={()=>onOpen(product.id)}
      onDelete={()=>onDelete(product)}
    />) : <View style={s.emptyState}>
      <View style={s.emptyIcon}><Ionicons name="cube-outline" size={34} color={C.blue}/></View>
      <Text style={s.emptyTitle}>{products.length?'No matching products':'No products created yet'}</Text>
      <Text style={s.emptyText}>{products.length?'Try a different search or filter.':'Create one product first. Then open it to add many colours and many checklist items.'}</Text>
      {!products.length?<TouchableOpacity style={s.emptyAddButton} onPress={onAdd}><Ionicons name="add" size={18} color="#fff"/><Text style={s.primaryButtonText}>Create first product</Text></TouchableOpacity>:null}
    </View>}
  </ScrollView>;
}

function Reports({ products }) {
  const totalColors=products.reduce((n,p)=>n+p.colors.length,0);
  const checkedColors=products.reduce((n,p)=>n+p.colors.filter(x=>x.checked).length,0);
  const totalTasks=products.reduce((n,p)=>n+p.checklist.length,0);
  const checkedTasks=products.reduce((n,p)=>n+p.checklist.filter(x=>x.checked).length,0);
  const total=totalColors+totalTasks;
  const done=checkedColors+checkedTasks;
  const pct=total?Math.round(done/total*100):0;
  return <ScrollView contentContainerStyle={s.content}>
    <Text style={s.listTitle}>Inspection report</Text>
    <Text style={s.listSubtitle}>Colour and checklist completion</Text>
    <View style={s.reportCard}>
      <Text style={s.reportLabel}>OVERALL CHECKING PROGRESS</Text>
      <Text style={s.reportPercent}>{pct}%</Text>
      <View style={s.reportTrack}><View style={[s.reportFill,{width:pct+'%'}]}/></View>
      <Text style={s.reportCaption}>{done} of {total} checks completed</Text>
    </View>
    <View style={s.reportStats}>
      <Stat label="Colours checked" value={checkedColors+'/'+totalColors} tone="blue" icon="color-palette-outline"/>
      <Stat label="Items checked" value={checkedTasks+'/'+totalTasks} tone="green" icon="checkbox-outline"/>
      <Stat label="Products" value={products.length} tone="amber" icon="cube-outline"/>
    </View>
  </ScrollView>;
}

function Settings({ onClear }) {
  return <ScrollView contentContainerStyle={s.content}>
    <Text style={s.listTitle}>Settings</Text>
    <Text style={s.listSubtitle}>App and data preferences</Text>
    <View style={s.settingCard}>
      <View style={s.settingIcon}><Ionicons name="phone-portrait-outline" size={21} color={C.blue}/></View>
      <View style={{flex:1}}>
        <Text style={s.settingTitle}>Offline local storage</Text>
        <Text style={s.settingDescription}>Products, colours and checklist ticks are saved on this phone. No account or internet required.</Text>
      </View>
      <Ionicons name="checkmark-circle" size={21} color={C.green}/>
    </View>
    <TouchableOpacity style={s.clearCard} onPress={onClear}>
      <Ionicons name="trash-outline" size={22} color={C.red}/>
      <View style={{flex:1}}>
        <Text style={s.clearTitle}>Clear all products</Text>
        <Text style={s.settingDescription}>Permanently remove all records on this phone.</Text>
      </View>
      <Ionicons name="chevron-forward" size={19} color={C.red}/>
    </TouchableOpacity>
    <Text style={s.version}>Check RO · Offline · Version 1.2.0</Text>
  </ScrollView>;
}

export default function App() {
  const [products,setProducts]=useState([]);
  const [tab,setTab]=useState('home');
  const [selectedProductId,setSelectedProductId]=useState(null);
  const [ready,setReady]=useState(false);

  useEffect(()=>{
    let alive=true;
    (async()=>{
      try {
        let raw=await AsyncStorage.getItem(STORAGE_KEY);
        if(!raw) raw=await AsyncStorage.getItem('check-ro-products-v2');
        if(!raw) raw=await AsyncStorage.getItem('check-ro-products-v1');
        if(raw && alive) {
          const parsed=JSON.parse(raw);
          if(Array.isArray(parsed)) setProducts(parsed.map(normalizeProduct));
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
      .catch(()=>Alert.alert('Save issue','Could not save your latest changes on this phone.'));
  },[products,ready]);

  const selectedProduct=products.find(p=>p.id===selectedProductId) || null;
  const createProduct=data=>{
    setProducts(current=>[data,...current]);
    setSelectedProductId(data.id);
    setTab('detail');
  };
  const updateProduct=data=>setProducts(current=>current.map(p=>p.id===data.id?data:p));
  const deleteProduct=product=>Alert.alert('Delete product?', 'Delete '+product.name+' and all its colours and checklist items?',[
    {text:'Cancel',style:'cancel'},
    {text:'Delete',style:'destructive',onPress:()=>{
      setProducts(current=>current.filter(p=>p.id!==product.id));
      if(selectedProductId===product.id){setSelectedProductId(null);setTab('home');}
    }}
  ]);
  const clearAll=()=>products.length?Alert.alert('Clear all products?', 'This permanently removes all products stored on this phone.',[
    {text:'Cancel',style:'cancel'},
    {text:'Clear all',style:'destructive',onPress:()=>{setProducts([]);setSelectedProductId(null);setTab('home');}}
  ]):Alert.alert('No products','There are no products to clear.');

  const nav=[
    {key:'home',label:'Home',icon:'home-outline',active:'home'},
    {key:'reports',label:'Reports',icon:'bar-chart-outline',active:'bar-chart'},
    {key:'settings',label:'Settings',icon:'settings-outline',active:'settings'}
  ];

  return <SafeAreaView style={s.safe}>
    <StatusBar barStyle="dark-content" backgroundColor={C.bg}/>
    <Header back={tab==='detail'||tab==='add'} onBack={()=>setTab('home')}/>
    <View style={{flex:1}}>
      {!ready ? <View style={s.loading}><Text style={s.loadingText}>Loading products...</Text></View>
      : tab==='add' ? <AddProductScreen onCreate={createProduct} onCancel={()=>setTab('home')}/>
      : tab==='detail' && selectedProduct ? <ProductDetailScreen key={selectedProduct.id} product={selectedProduct} onUpdate={updateProduct} onBack={()=>setTab('home')}/>
      : tab==='reports' ? <Reports products={products}/>
      : tab==='settings' ? <Settings onClear={clearAll}/>
      : <Home products={products} onAdd={()=>setTab('add')} onOpen={id=>{setSelectedProductId(id);setTab('detail');}} onDelete={deleteProduct}/>}
    </View>
    {tab!=='detail' && tab!=='add' ? <View style={s.bottomNav}>{nav.map(item=>{
      const active=tab===item.key;
      return <TouchableOpacity key={item.key} onPress={()=>setTab(item.key)} style={s.navItem}>
        <View style={[s.navIcon,active&&s.navIconActive]}><Ionicons name={active?item.active:item.icon} size={21} color={active?C.blue:'#7B8798'}/></View>
        <Text style={[s.navLabel,active&&s.navLabelActive]}>{item.label}</Text>
      </TouchableOpacity>;
    })}</View>:null}
  </SafeAreaView>;
}

const s=StyleSheet.create({
  safe:{flex:1,backgroundColor:C.bg},
  header:{height:62,paddingHorizontal:18,flexDirection:'row',alignItems:'center',gap:10},
  back:{paddingRight:1},
  brandIcon:{width:36,height:36,borderRadius:12,backgroundColor:C.blue,alignItems:'center',justifyContent:'center'},
  brandTitle:{fontSize:14,fontWeight:'900',letterSpacing:1,color:C.ink},
  brandSub:{fontSize:10,color:C.muted,marginTop:2},
  offlineBadge:{flexDirection:'row',alignItems:'center',gap:5,backgroundColor:'#EAF7EF',borderRadius:20,paddingHorizontal:9,paddingVertical:6},
  dot:{width:6,height:6,borderRadius:3,backgroundColor:'#239B5C'},
  offlineText:{fontSize:10,fontWeight:'700',color:'#26764C'},
  content:{paddingHorizontal:16,paddingTop:7,paddingBottom:24},
  hero:{backgroundColor:C.blue,borderRadius:20,padding:17,flexDirection:'row',alignItems:'center',gap:12,marginBottom:14},
  heroIcon:{width:46,height:46,borderRadius:15,backgroundColor:'rgba(255,255,255,0.18)',alignItems:'center',justifyContent:'center'},
  heroTitle:{fontSize:19,fontWeight:'900',color:'#fff'},
  heroSubtitle:{fontSize:10,color:'#DCEAFF',marginTop:4},
  statsRow:{flexDirection:'row',gap:8,marginBottom:13},
  stat:{flex:1,backgroundColor:'#fff',borderWidth:1,borderColor:C.border,borderRadius:16,padding:11,minHeight:99},
  statIcon:{width:31,height:31,borderRadius:11,alignItems:'center',justifyContent:'center',marginBottom:6},
  statValue:{fontSize:19,fontWeight:'900',color:C.ink},
  statLabel:{fontSize:9,fontWeight:'700',color:C.muted,marginTop:2},
  addProductBanner:{flexDirection:'row',alignItems:'center',gap:11,padding:13,backgroundColor:'#fff',borderRadius:17,borderWidth:1,borderColor:'#DCE8FA',marginBottom:20},
  addProductIcon:{width:42,height:42,borderRadius:14,backgroundColor:C.blue,alignItems:'center',justifyContent:'center'},
  addProductTitle:{fontSize:14,fontWeight:'800',color:C.ink},
  addProductSubtitle:{fontSize:10,color:C.muted,marginTop:3},
  listHeading:{marginBottom:11},
  listTitle:{fontSize:19,fontWeight:'900',color:C.ink},
  listSubtitle:{fontSize:11,color:C.muted,marginTop:3,marginBottom:12},
  searchBox:{height:46,backgroundColor:'#fff',borderColor:C.border,borderWidth:1,borderRadius:13,paddingHorizontal:12,flexDirection:'row',alignItems:'center',gap:8,marginBottom:10},
  searchInput:{flex:1,fontSize:12,color:C.ink,paddingVertical:0},
  filters:{flexDirection:'row',gap:8,marginBottom:12},
  filter:{backgroundColor:'#E9EEF6',paddingVertical:8,paddingHorizontal:14,borderRadius:20},
  filterActive:{backgroundColor:C.blue},
  filterText:{fontSize:11,fontWeight:'700',color:'#66758A'},
  filterTextActive:{color:'#fff'},
  productCard:{flexDirection:'row',gap:8,padding:14,backgroundColor:'#fff',borderRadius:17,borderWidth:1,borderColor:C.border,marginBottom:10},
  productTopLine:{flexDirection:'row',alignItems:'center',gap:8},
  productName:{flex:1,fontSize:15,fontWeight:'900',color:C.ink},
  statusPill:{paddingVertical:5,paddingHorizontal:8,borderRadius:20},
  statusDone:{backgroundColor:C.greenBg},
  statusPending:{backgroundColor:C.amberBg},
  statusText:{fontSize:10,fontWeight:'800'},
  productDescription:{fontSize:11,color:C.muted,marginTop:5},
  summaryLine:{flexDirection:'row',alignItems:'center',gap:4,marginTop:10,flexWrap:'wrap'},
  summaryText:{fontSize:10,color:'#536176',fontWeight:'700'},
  summaryDivider:{width:1,height:13,backgroundColor:C.border,marginHorizontal:5},
  miniColors:{flexDirection:'row',flexWrap:'wrap',gap:9,marginTop:9},
  miniColor:{flexDirection:'row',alignItems:'center',gap:4},
  swatch:{width:14,height:14,borderRadius:7,borderWidth:1},
  miniColorText:{fontSize:10,color:'#536176'},
  moreColors:{fontSize:10,color:C.muted,fontWeight:'800'},
  progressWrap:{marginTop:11,flexDirection:'row',alignItems:'center',gap:8},
  progressTrack:{height:6,flex:1,backgroundColor:'#EAF0F7',borderRadius:5,overflow:'hidden'},
  progressFill:{height:6,backgroundColor:C.green,borderRadius:5},
  progressLabel:{fontSize:9,color:C.muted,fontWeight:'700'},
  openHint:{fontSize:9,color:'#9AA6B7',marginTop:7},
  deleteIcon:{paddingHorizontal:3,paddingTop:3},
  emptyState:{alignItems:'center',backgroundColor:'#fff',borderWidth:1,borderColor:C.border,borderRadius:19,padding:25},
  emptyIcon:{width:65,height:65,borderRadius:21,backgroundColor:C.blueBg,alignItems:'center',justifyContent:'center',marginBottom:12},
  emptyTitle:{fontSize:16,fontWeight:'900',color:C.ink},
  emptyText:{fontSize:11,color:C.muted,textAlign:'center',lineHeight:17,marginTop:6,marginBottom:15},
  emptyAddButton:{flexDirection:'row',alignItems:'center',gap:7,backgroundColor:C.blue,paddingHorizontal:15,paddingVertical:10,borderRadius:12},
  formPage:{padding:16,paddingBottom:30},
  detailPage:{padding:16,paddingBottom:35},
  backLink:{flexDirection:'row',alignItems:'center',gap:7,marginBottom:16},
  backText:{fontSize:12,fontWeight:'700',color:C.ink},
  formIcon:{width:50,height:50,borderRadius:16,backgroundColor:C.blueBg,alignItems:'center',justifyContent:'center',marginBottom:11},
  formTitle:{fontSize:24,fontWeight:'900',color:C.ink},
  formSubtitle:{fontSize:11,color:C.muted,marginTop:5,marginBottom:16,lineHeight:17},
  formCard:{backgroundColor:'#fff',borderRadius:19,borderWidth:1,borderColor:C.border,padding:16},
  label:{fontSize:12,fontWeight:'800',color:C.ink,marginBottom:8},
  optional:{fontSize:10,fontWeight:'500',color:C.muted},
  input:{minHeight:46,borderRadius:11,borderWidth:1,borderColor:'#DCE4EF',paddingHorizontal:11,color:C.ink,fontSize:12,backgroundColor:'#FCFDFF'},
  textArea:{height:85,paddingTop:10},
  error:{fontSize:11,color:C.red,marginTop:9,fontWeight:'700'},
  primaryButton:{height:49,backgroundColor:C.blue,borderRadius:12,marginTop:17,flexDirection:'row',alignItems:'center',justifyContent:'center',gap:8},
  primaryButtonText:{fontSize:13,fontWeight:'900',color:'#fff'},
  detailHero:{backgroundColor:C.blue,borderRadius:18,padding:15,flexDirection:'row',alignItems:'center',gap:11},
  detailHeroIcon:{width:43,height:43,borderRadius:14,backgroundColor:'rgba(255,255,255,0.2)',alignItems:'center',justifyContent:'center'},
  detailProductName:{fontSize:17,fontWeight:'900',color:'#fff'},
  detailProductSub:{fontSize:10,color:'#E0EBFF',marginTop:4},
  detailDescription:{fontSize:11,color:C.muted,marginTop:9,marginHorizontal:2},
  overallProgress:{backgroundColor:'#fff',borderWidth:1,borderColor:C.border,borderRadius:14,padding:13,marginTop:12,marginBottom:14},
  overallProgressTop:{flexDirection:'row',justifyContent:'space-between',alignItems:'center'},
  overallProgressTitle:{fontSize:11,fontWeight:'800',color:C.ink},
  overallProgressValue:{fontSize:14,fontWeight:'900',color:C.blue},
  sectionCard:{backgroundColor:'#fff',borderWidth:1,borderColor:C.border,borderRadius:17,padding:14,marginBottom:13},
  sectionHead:{flexDirection:'row',alignItems:'center',gap:9,marginBottom:12},
  sectionNumber:{width:27,height:27,borderRadius:9,backgroundColor:C.blueBg,alignItems:'center',justifyContent:'center'},
  sectionNumberText:{fontSize:12,fontWeight:'900',color:C.blue},
  sectionTitle:{fontSize:14,fontWeight:'900',color:C.ink},
  sectionSubtitle:{fontSize:10,color:C.muted,lineHeight:15,marginTop:3},
  sectionCount:{fontSize:9,fontWeight:'800',color:C.blue,backgroundColor:C.blueBg,paddingHorizontal:7,paddingVertical:5,borderRadius:10},
  addInputRow:{flexDirection:'row',alignItems:'center',gap:7},
  addItemButton:{height:46,paddingHorizontal:10,backgroundColor:C.blue,borderRadius:11,flexDirection:'row',alignItems:'center',justifyContent:'center',gap:3},
  addItemButtonText:{fontSize:10,fontWeight:'900',color:'#fff'},
  emptySectionText:{fontSize:10,color:'#98A4B4',paddingVertical:11},
  rowsList:{marginTop:7},
  detailRow:{minHeight:48,flexDirection:'row',alignItems:'center',gap:9,paddingVertical:7,borderBottomWidth:1,borderBottomColor:'#EEF2F7'},
  checkbox:{width:24,height:24,borderRadius:7,borderWidth:1.7,borderColor:'#A6B2C2',alignItems:'center',justifyContent:'center'},
  checkboxOn:{backgroundColor:C.green,borderColor:C.green},
  detailRowLabel:{flex:1,fontSize:12,fontWeight:'700',color:C.ink},
  detailRowChecked:{color:C.muted,textDecorationLine:'line-through'},
  rowStatus:{fontSize:9,color:C.amber,fontWeight:'700'},
  rowStatusChecked:{color:C.green},
  rowDelete:{paddingLeft:2},
  sectionFooter:{fontSize:10,color:C.green,fontWeight:'800',marginTop:9},
  extraRow:{flexDirection:'row',alignItems:'center',backgroundColor:'#F7F9FC',borderRadius:10,padding:10,marginBottom:7},
  extraLabel:{fontSize:10,fontWeight:'800',color:C.muted},
  extraValue:{fontSize:12,fontWeight:'700',color:C.ink,marginTop:2},
  extraAddButton:{flexDirection:'row',alignItems:'center',gap:6,paddingVertical:11},
  extraAddText:{fontSize:11,fontWeight:'800',color:C.blue},
  savedNotice:{flexDirection:'row',alignItems:'center',justifyContent:'center',gap:6,marginTop:4,marginBottom:15},
  savedNoticeText:{fontSize:10,color:C.green,fontWeight:'700'},
  reportCard:{backgroundColor:C.blue,borderRadius:19,padding:20,marginTop:6},
  reportLabel:{fontSize:10,fontWeight:'900',letterSpacing:1,color:'#DCEAFF'},
  reportPercent:{fontSize:42,fontWeight:'900',color:'#fff',marginTop:7},
  reportTrack:{height:9,backgroundColor:'rgba(255,255,255,0.23)',borderRadius:9,overflow:'hidden',marginTop:10},
  reportFill:{height:9,backgroundColor:'#fff',borderRadius:9},
  reportCaption:{fontSize:11,color:'#E3EEFF',marginTop:10},
  reportStats:{flexDirection:'row',gap:8,marginTop:14},
  settingCard:{flexDirection:'row',alignItems:'center',gap:11,backgroundColor:'#fff',padding:14,borderRadius:16,borderWidth:1,borderColor:C.border,marginTop:12},
  settingIcon:{width:40,height:40,borderRadius:12,backgroundColor:C.blueBg,alignItems:'center',justifyContent:'center'},
  settingTitle:{fontSize:13,fontWeight:'800',color:C.ink},
  settingDescription:{fontSize:10,color:C.muted,marginTop:3,lineHeight:15},
  clearCard:{flexDirection:'row',alignItems:'center',gap:11,backgroundColor:'#fff',padding:14,borderRadius:16,borderWidth:1,borderColor:'#F1DCDC',marginTop:10},
  clearTitle:{fontSize:13,fontWeight:'800',color:C.red},
  version:{fontSize:10,color:'#9AA6B7',textAlign:'center',marginTop:28},
  bottomNav:{minHeight:64,paddingBottom:Platform.OS==='android'?5:0,backgroundColor:'#fff',borderTopWidth:1,borderTopColor:C.border,flexDirection:'row',alignItems:'center',justifyContent:'space-around'},
  navItem:{flex:1,alignItems:'center',justifyContent:'center',paddingTop:5,gap:2},
  navIcon:{width:36,height:29,borderRadius:10,alignItems:'center',justifyContent:'center'},
  navIconActive:{backgroundColor:C.blueBg},
  navLabel:{fontSize:9,color:'#8491A3',fontWeight:'600'},
  navLabelActive:{color:C.blue,fontWeight:'900'},
  loading:{flex:1,alignItems:'center',justifyContent:'center'},
  loadingText:{fontSize:13,color:C.muted}
});
