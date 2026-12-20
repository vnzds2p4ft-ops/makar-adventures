// A purely visual mapping; difficulty, availability and earned stars remain the model's.
export function map43Medallion(model){
 if(!model.open)return 'locked';
 if(model.current)return 'current';
 if(model.done)return 'done';
 return null;
}
