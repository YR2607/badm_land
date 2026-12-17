import {useRef,useEffect} from 'react';
import L from 'leaflet';
import 'leaflet/dist/leaflet.css';
import {CmsContactGymCard} from '../lib/cms';
import {useClub} from '../lib/club';

// Coordinates of the existing Maps place links, until editors set the point in Studio.
const locations:Record<string,L.LatLngTuple>={
 '7HGXACRCKE45tkJNA':[47.0273555,28.8211664],
 'BDFJzVN3osPNK2k9A':[47.0355603,28.8116105],
 'U9aDsvALm2UC44Ci6':[46.9956637,28.828533]
};
export default function GymMap({gyms}:{gyms:CmsContactGymCard[]}){
 const ref=useRef<HTMLDivElement>(null),c=useClub();
 useEffect(()=>{
 if(!ref.current)return;
 const map=L.map(ref.current,{scrollWheelZoom:false}).setView([47.02,28.82],12);
 L.tileLayer('https://tile.openstreetmap.org/{z}/{x}/{y}.png',{attribution:'© <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>'}).addTo(map);
 const bounds=L.latLngBounds([]);
 gyms.forEach((gym,index)=>{
 const point:L.LatLngTuple=gym.location?[gym.location.lat,gym.location.lng]:locations[gym.mapUrl?.split('/').pop()||''];
 if(!point)return;
 bounds.extend(point);
 const popup=document.createElement('div');
 popup.textContent=gym.name+' · '+gym.address;
 if(gym.mapUrl?.startsWith('https://')){
 const a=document.createElement('a');a.href=gym.mapUrl;a.textContent=c.route;a.className='block mt-2';a.target='_blank';a.rel='noopener noreferrer';popup.append(a)
 }
 L.marker(point,{title:gym.name,icon:L.divIcon({className:'venue-pin',html:String(index+1),iconSize:[36,36]})}).bindPopup(popup).addTo(map);
 });
 if(bounds.isValid())map.fitBounds(bounds,{padding:[34,34],maxZoom:15});
 return ()=>{map.remove()};
 },[gyms,c.route]);
 return <div ref={ref} className="h-80 rounded-2xl isolate mb-6" aria-label={c.choose}/>;
}
