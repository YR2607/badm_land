import {Component, ReactNode} from 'react';
import {clubPhone,tel} from '../lib/club';

export default class Recovery extends Component<{children:ReactNode},{failed:boolean}>{
 state={failed:false};
 static getDerivedStateFromError(){return {failed:true}}
 render(){
 if(!this.state.failed)return this.props.children;
 const lang=location.pathname.split('/')[1];
 const label=lang==='ru'?'Обновить страницу':lang==='en'?'Reload page':'Reîncarcă pagina';
 return <main role="alert" className="min-h-screen flex flex-col items-center justify-center gap-5"><h1 className="text-5xl">Altius</h1><button type="button" className="action" onClick={()=>location.reload()}>{label}</button><a href={tel(clubPhone)}>{clubPhone}</a></main>
 }
}
