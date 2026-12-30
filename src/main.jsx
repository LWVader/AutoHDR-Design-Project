import React,{useEffect,useState} from "react";
import {createRoot} from "react-dom/client";
import {EditLanding} from "@/app/edit/_components/EditLanding";
import {Chrome} from "./chrome";
import {readRoute} from "./routing";

function App(){
  const [route,setRoute]=useState(readRoute);
  const {tab,asset}=route;
  useEffect(()=>{
    const update=()=>{
      const next=readRoute();
      if(next.asset || asset || next.tab!==tab) window.scrollTo(0,0);
      setRoute(next);
    };
    window.addEventListener("hashchange",update);
    return ()=>window.removeEventListener("hashchange",update);
  },[tab,asset]);
  // Detail hashes are served by the dedicated static tool route loader.
  if(asset)return null;
  return <>
    <Chrome tab={tab} detail={false}/>
    <div className="ListingsWorkspace-module-scss-module__RD0acG__workspace">
      <div className="ListingsWorkspace-module-scss-module__RD0acG__content">
        <div style={{opacity:1}}>
          <EditLanding/>
        </div>
      </div>
    </div>
  </>;
}
createRoot(document.getElementById("editor")).render(<App/>);
