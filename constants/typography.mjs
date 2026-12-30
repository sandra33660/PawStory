// Explicit, separately named static faces: Android must not synthesize a
// weight or resolve a system/OEM family when the user's device font changes.
export const bodyFaces=Object.freeze({
 regular:'Inter-Regular',medium:'Inter-Medium',semibold:'Inter-SemiBold',bold:'Inter-Bold',
});
export const headingFaces=Object.freeze({regular:'Lora-Regular',semibold:'Lora-SemiBold'});
export const requiredFaces=Object.freeze([...Object.values(bodyFaces),...Object.values(headingFaces)]);
export function getTypeface(style={}) {
 const requested=style.fontFamily;
 const value=style.fontWeight;
 const weight=value==='bold'?700:value==='normal'||value==null?400:Number(value);
 if(typeof requested==='string'&&requested.startsWith('Lora-'))return weight>=600||requested===headingFaces.semibold?headingFaces.semibold:headingFaces.regular;
 if(requested===bodyFaces.bold||weight>=700)return bodyFaces.bold;
 if(requested===bodyFaces.semibold||weight>=600)return bodyFaces.semibold;
 if(requested===bodyFaces.medium||weight>=500)return bodyFaces.medium;
 return bodyFaces.regular;
}
