import QtQuick
import QtQuick.Controls as Controls
import org.kde.kirigami as Kirigami

Kirigami.FormLayout {
    property alias cfg_Animate: animation.checked
    property alias cfg_Scale: sceneScale.value

    Controls.CheckBox {
        id: animation
        Kirigami.FormData.label: i18n("Motion:")
        text: i18n("Animate flames and embers")
    }

    Controls.SpinBox {
        id: sceneScale
        Kirigami.FormData.label: i18n("Scene size:")
        from: 55
        to: 125
        stepSize: 5
    }
}
