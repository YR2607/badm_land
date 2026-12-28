export const covers:Record<string,string>={
  "/about": "https://cdn.sanity.io/images/ctgwxc8c/production/1ebfeb64464a1df5206b3a8fdfa01bbcbf7df6ec-1280x960.jpg",
  "/services": "https://cdn.sanity.io/images/ctgwxc8c/production/b65e50cb3aa3d287a91b10d654ac04a959744ffe-2048x1365.jpg",
  "/gyms": "https://cdn.sanity.io/images/ctgwxc8c/production/e168298e34db6fbd3d08e2f96cdb10215a4408ce-1600x1062.jpg",
  "/gallery": "https://cdn.sanity.io/images/ctgwxc8c/production/e5bb53dd4840e7e26d507e55cb668c525d152222-2048x1536.jpg",
  "/blog": "https://cdn.sanity.io/images/ctgwxc8c/production/181e1e987d366496316328d19bdc1df572e6385a-6000x4000.jpg",
  "kids": "https://cdn.sanity.io/images/ctgwxc8c/production/1bae5ce08fbbf1c11123513365e2366e7cc7fac1-1280x960.jpg",
  "adult": "https://cdn.sanity.io/images/ctgwxc8c/production/b04a8cf1ef0a99678556e705b7a9f8fe33e26ada-600x400.jpg",
  "court": "https://cdn.sanity.io/images/ctgwxc8c/production/2b41850c695acfc5a6c964fadfb429add6e1689c-1600x1017.jpg"
}
// Which part of each photo stays in view when the cover crops it: keeps heads, hands and cups in frame.
export const coverFocus:Record<string,string>={
  "/about":"50% 25%","/services":"50% 12%","/gyms":"50% 62%","/gallery":"50% 45%","/blog":"50% 30%",
  "kids":"50% 8%","adult":"50% 55%","court":"50% 60%"
}
export const coverWidths=[480,800,1280];
export const coverSizes='(max-width:900px) 100vw, 58vw';
export const coverUrl=(photo:string,w:number)=>`${photo}?auto=format&q=60&w=${w}`;
export const coverSrcSet=(photo:string)=>coverWidths.map(w=>`${coverUrl(photo,w)} ${w}w`).join(',');
// Club life on the home page, from the club's own gallery: photo and the point kept in view. The first one is shown large.
export const clubPhotos:[string,string][]=[
  ['https://cdn.sanity.io/images/ctgwxc8c/production/043ee265d8eb585ab110375a39d9771953c54c91-1280x964.jpg','50% 80%'],
  ['https://cdn.sanity.io/images/ctgwxc8c/production/b9cb961e50b41f287354d5dd7810ad0a39970b41-964x1280.jpg','50% 55%'],
  ['https://cdn.sanity.io/images/ctgwxc8c/production/5d596c5d5a5fe6df342009994434341f84e045d9-1280x964.jpg','60% 70%'],
  ['https://cdn.sanity.io/images/ctgwxc8c/production/73a35d5c99b748ddb413b737308cf59749a2a130-1280x960.jpg','50% 60%'],
  ['https://cdn.sanity.io/images/ctgwxc8c/production/94eecdb71f23867e00258454fac1138ea1f87f4d-964x1280.jpg','50% 60%']
];
