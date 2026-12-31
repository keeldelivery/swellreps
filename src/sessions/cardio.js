// The user reports continuous bike/treadmill work; screen visibility is not a work sensor.
export function continuousCardio(ex){
 return !!ex&&(ex.equipmentRequired?.some(id=>['stationary_bike','treadmill'].includes(id))||['bike_easy','ex_cardio_bike','ex_treadmill_walk','SG-0234'].includes(ex.id));
}
