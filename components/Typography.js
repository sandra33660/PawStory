import React,{forwardRef} from 'react';
import {StyleSheet,Text as NativeText,TextInput as NativeTextInput} from 'react-native';
import {getTypeface} from '../constants/typography.mjs';
import {colors} from '../constants/colors';

// All app-owned text passes here, including navigation, labels, text
// inputs, captions and the demo banner. The custom font face itself encodes
// the weight, so do not pass 500/600/700 down to Android's font resolver.
export const Text=forwardRef(function PawText({style,...props},ref){
 const face=getTypeface(StyleSheet.flatten(style)||{});
 return <NativeText ref={ref} {...props} style={[{color:colors.textDark},style,{fontFamily:face,fontWeight:'normal'}]}/>;
});
export const TextInput=forwardRef(function PawTextInput({style,placeholderTextColor=colors.textDisabled,...props},ref){
 const face=getTypeface(StyleSheet.flatten(style)||{});
 return <NativeTextInput ref={ref} {...props} placeholderTextColor={placeholderTextColor} style={[{color:colors.textDark},style,{fontFamily:face,fontWeight:'normal'}]}/>;
});
