const repeat=(items,n)=>Array.from({length:n},()=>items).flat()
const point=[1,2,3,4,3,2]
export const examples={
  harbor:{shafts:4,left:3,right:3,threading:repeat(point,8),
    lifts:[...repeat([5,10],3),...repeat([3,6,12,9],3),7,14,13,11,13,14,7,11,
      ...repeat([9,12,6,3],3),...repeat([10,5],3)]},
  eight:{shafts:8,left:4,right:4,threading:repeat([1,5,2,6,3,7,4,8],6),
    lifts:repeat([1,32,2,64,4,128,8,16,17,34,68,136,24,33,66,132],2)},
  tide:{shafts:8,left:5,right:5,threading:repeat([1,5,2,6,3,7,4,8],6),
    lifts:repeat([3,192,6,144,12,48,9,96,51,204,102,153,99,198],3)},
  triangle:{shafts:3,left:2,right:2,threading:repeat([1,2,3],8),
    lifts:repeat([1,2,4,3,5,6],3)}
}
