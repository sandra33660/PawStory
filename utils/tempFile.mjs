// Cleanup covers writes/downloads that throw before sharing, and user cancellation.
export async function withTemporaryFile(path,remove,work){
 try{return await work(path);}
 finally{await remove(path).catch(()=>{});}
}
