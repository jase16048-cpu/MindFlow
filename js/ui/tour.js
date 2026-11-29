/* tour — first-run tour */
 const TOUR_STEPS=[
   ["tour_s1_t","tour_s1_p"],
   ["tour_s2_t","tour_s2_p"],
   ["tour_s3_t","tour_s3_p"],
   ["tour_s4_t","tour_s4_p"],
   ["tour_s5_t","tour_s5_p"],
   ["tour_s6_t","tour_s6_p"]
 ];
 function maybeShowTour(){if(!session)return;if(localStorage.getItem("mindflow-tour-seen-v1"))return;openTour()}
 function openTour(){tourStep=0;$("#tourOverlay").classList.remove("hidden");renderTour()}
 function closeTour(){localStorage.setItem("mindflow-tour-seen-v1","1");$("#tourOverlay").classList.add("hidden")}
 function renderTour(){const s=TOUR_STEPS[tourStep];$("#tourTitle").textContent=t(s[0]);$("#tourText").textContent=t(s[1]);$("#tourProgress").innerHTML=TOUR_STEPS.map((_,i)=>`<span class="${i<=tourStep?"active":""}"></span>`).join("");$("#tourNext").textContent=tourStep===TOUR_STEPS.length-1?t("tour_start"):t("tour_next")}
 function nextTour(){if(tourStep<TOUR_STEPS.length-1){tourStep++;renderTour()}else closeTour()}
