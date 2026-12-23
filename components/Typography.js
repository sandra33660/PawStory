import React,{forwardRef} from 'react';
import {StyleSheet,View,Text as NativeText,TextInput as NativeTextInput} from 'react-native';
import {getTypeface} from '../constants/typography.mjs';
import {colors} from '../constants/colors';

// All app-owned text passes here, including navigation, labels, text
// inputs, captions and the demo banner. The custom font face itself encodes
// the weight, so do not pass 500/600/700 down to Android's font resolver.
export const Text=forwardRef(function PawText({style,...props},ref){
 const face=getTypeface(StyleSheet.flatten(style)||{});
 return <NativeText ref={ref} {...props} style={[{color:colors.textDark},style,{fontFamily:face,fontWeight:'normal'}]}/>;
});

// Some Android OEMs apply the system typeface to EditText's native hint
// despite a custom input typeface. Draw empty-field hints as PawStory Text
// instead, while retaining one real editable field and its accessible label.
export const TextInput=forwardRef(function PawTextInput({
 style,placeholder,placeholderTextColor=colors.textDisabled,accessibilityLabel,
 value,defaultValue,onChangeText,multiline=false,...props
},ref){
 const flat=StyleSheet.flatten(style)||{};
 const face=getTypeface(flat);
 const [uncontrolled,setUncontrolled]=React.useState(defaultValue??'');
 const current=value??uncontrolled;
 const handleChange=text=>{if(value==null)setUncontrolled(text);onChangeText?.(text);};
 // These styles describe how the original field sits in its parent, not
 // its visual interior. Preserve them on the wrapper to position the hint.
 const frame={};
 const input={...flat};
 for(const key of Object.keys(flat)){
   if(/^margin/.test(key)||['width','minWidth','maxWidth','alignSelf','flex','flexGrow','flexShrink','flexBasis','position','top','right','bottom','left','start','end'].includes(key)){
     frame[key]=flat[key];delete input[key];
   }
 }
 const padLeft=(flat.paddingLeft??flat.paddingHorizontal??flat.padding??0)+(flat.borderLeftWidth??flat.borderWidth??0);
 const padRight=(flat.paddingRight??flat.paddingHorizontal??flat.padding??0)+(flat.borderRightWidth??flat.borderWidth??0);
 const padTop=(flat.paddingTop??flat.paddingVertical??flat.padding??0)+(flat.borderTopWidth??flat.borderWidth??0);
 const padBottom=(flat.paddingBottom??flat.paddingVertical??flat.padding??0)+(flat.borderBottomWidth??flat.borderWidth??0);
 const topAligned=multiline||flat.textAlignVertical==='top';
 return <View style={[{position:'relative'},frame]}>
   <NativeTextInput ref={ref} {...props} value={value} defaultValue={defaultValue} multiline={multiline}
     onChangeText={handleChange} accessibilityLabel={accessibilityLabel||placeholder}
     placeholder="" placeholderTextColor={placeholderTextColor} 
     style={[{color:colors.textDark,width:'100%'},input,{fontFamily:face,fontWeight:'normal'}]}/>
   {placeholder&&!current?<View pointerEvents="none" accessible={false} importantForAccessibility="no-hide-descendants"
       style={{position:'absolute',left:padLeft,right:padRight,top:padTop,bottom:padBottom,justifyContent:topAligned?'flex-start':'center',overflow:'hidden'}}>
     <Text accessible={false} importantForAccessibility="no" numberOfLines={topAligned?undefined:1}
       style={{color:placeholderTextColor,fontFamily:face,fontSize:flat.fontSize,textAlign:flat.textAlign,fontWeight:flat.fontWeight,lineHeight:flat.lineHeight}}>{placeholder}</Text>
   </View>:null}
 </View>;
});
